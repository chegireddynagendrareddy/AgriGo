import { Router, Request, Response } from 'express';
import { supabase } from '../server';
import { 
  sendAdminOrderNotification, 
  sendCustomerOrderPlaced, 
  sendCustomerOrderStatusUpdate,
  EmailOrderDetails 
} from '../services/emailService';
import Razorpay from 'razorpay';

const router = Router();

// Initialize Razorpay only if keys are available, otherwise mock it
const razorpayKeyId = process.env.RAZORPAY_KEY_ID || '';
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || '';
const razorpay = razorpayKeyId && razorpayKeySecret 
  ? new Razorpay({ key_id: razorpayKeyId, key_secret: razorpayKeySecret }) 
  : null;

if (!razorpay) {
  console.warn('⚠️ Razorpay credentials not set. Online payment will run in Sandbox Mock mode.');
}

interface CartItemInput {
  productId: string;
  quantity: number;
}

interface CheckoutInput {
  customerId: string;
  shippingAddress: {
    full_name: string;
    phone: string;
    address: string;
    city: string;
    district: string;
    state: string;
    pincode: string;
  };
  paymentMethod: 'COD' | 'online';
  cartItems: CartItemInput[];
}

/**
 * Helper to fetch detailed order information for email sending.
 */
async function getEmailOrderDetails(orderId: string): Promise<EmailOrderDetails | null> {
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .select('*, customer:customer_id(full_name, email, phone)')
    .eq('id', orderId)
    .single();

  if (orderErr || !order) return null;

  const { data: items, error: itemsErr } = await supabase
    .from('order_items')
    .select('*')
    .eq('order_id', orderId);

  if (itemsErr || !items) return null;

  const addressObj = order.shipping_address;
  const addressStr = `${addressObj.address}, ${addressObj.city || addressObj.village}, ${addressObj.district}, ${addressObj.state} - ${addressObj.pincode}`;

  return {
    orderId: order.id,
    orderNumber: order.order_number,
    customerName: order.customer?.full_name || 'Valued Customer',
    customerPhone: order.customer?.phone || addressObj.phone || '',
    customerEmail: order.customer?.email || '',
    deliveryAddress: addressStr,
    products: items.map((i: any) => ({
      name: i.product_name,
      quantity: Number(i.quantity),
      price: Number(i.price),
      total: Number(i.total),
    })),
    subtotal: Number(order.subtotal),
    deliveryFee: Number(order.delivery_fee),
    totalAmount: Number(order.total_amount),
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    orderDate: new Date(order.created_at).toLocaleDateString(),
    rejectionReason: order.rejection_reason
  };
}

/**
 * POST /api/orders/checkout
 * Create split orders based on cart contents
 */
router.post('/checkout', async (req: Request, res: Response): Promise<void> => {
  const { customerId, shippingAddress, paymentMethod, cartItems } = req.body as CheckoutInput;

  if (!customerId || !shippingAddress || !paymentMethod || !cartItems || cartItems.length === 0) {
    res.status(400).json({ error: 'Missing required checkout information.' });
    return;
  }

  try {
    // 1. Fetch products and check stock availability
    const productIds = cartItems.map(item => item.productId);
    const { data: products, error: prodErr } = await supabase
      .from('products')
      .select('*, farmer:farmer_id(id, farm_name)')
      .in('id', productIds);

    if (prodErr || !products || products.length === 0) {
      res.status(400).json({ error: 'Failed to retrieve products from store.' });
      return;
    }

    // Map items for validation
    const itemMap = new Map<string, CartItemInput>();
    cartItems.forEach(item => itemMap.set(item.productId, item));

    // Validate stock and group products by farmer
    const productsByFarmer = new Map<string, any[]>();
    for (const product of products) {
      const cartItem = itemMap.get(product.id);
      if (!cartItem) continue;

      if (Number(product.stock_quantity) < cartItem.quantity) {
        res.status(400).json({ 
          error: `Insufficient stock for ${product.name}. Available: ${product.stock_quantity} ${product.unit}, requested: ${cartItem.quantity} ${product.unit}` 
        });
        return;
      }

      if (!productsByFarmer.has(product.farmer_id)) {
        productsByFarmer.set(product.farmer_id, []);
      }
      productsByFarmer.get(product.farmer_id)!.push({
        ...product,
        requested_quantity: cartItem.quantity
      });
    }

    // 2. Process checkout records
    const createdOrders: any[] = [];
    let overallTotal = 0;

    // We charge ₹40 delivery fee per farmer order
    const DELIVERY_FEE_PER_FARMER = 40.00;

    // Start a transaction-like sequence (sequentially creating records)
    for (const [farmerId, farmerProducts] of productsByFarmer.entries()) {
      let subtotal = 0;
      farmerProducts.forEach(p => {
        subtotal += Number(p.price) * p.requested_quantity;
      });

      const deliveryFee = DELIVERY_FEE_PER_FARMER;
      const totalAmount = subtotal + deliveryFee;
      overallTotal += totalAmount;

      // Call database function to generate a unique order number
      const { data: orderNumber, error: numErr } = await supabase
        .rpc('generate_order_number');
      
      const uniqueOrderNumber = numErr ? `AGR-${Date.now()}` : orderNumber;

      // Insert Order record (bypasses RLS using server key)
      const { data: order, error: orderErr } = await supabase
        .from('orders')
        .insert({
          order_number: uniqueOrderNumber,
          customer_id: customerId,
          farmer_id: farmerId,
          subtotal,
          delivery_fee: deliveryFee,
          total_amount: totalAmount,
          payment_method: paymentMethod,
          payment_status: 'pending',
          order_status: 'pending',
          shipping_address: shippingAddress
        })
        .select()
        .single();

      if (orderErr || !order) {
        throw new Error(`Failed to create order for farmer: ${orderErr?.message}`);
      }

      // Insert Order Items
      const orderItemsToInsert = farmerProducts.map(p => ({
        order_id: order.id,
        product_id: p.id,
        product_name: p.name,
        quantity: p.requested_quantity,
        price: p.price,
        total: Number(p.price) * p.requested_quantity
      }));

      const { error: itemsErr } = await supabase
        .from('order_items')
        .insert(orderItemsToInsert);

      if (itemsErr) {
        throw new Error(`Failed to insert order items: ${itemsErr.message}`);
      }

      // Decrement stock immediately to reserve it
      for (const p of farmerProducts) {
        const { error: stockErr } = await supabase
          .from('products')
          .update({ stock_quantity: Number(p.stock_quantity) - p.requested_quantity })
          .eq('id', p.id);
        
        if (stockErr) {
          throw new Error(`Failed to update stock quantity: ${stockErr.message}`);
        }
      }

      // Create In-App Notifications
      // For Farmer
      await supabase.from('notifications').insert({
        user_id: farmerId,
        title: 'New Order Received',
        message: `You have received a new order ${uniqueOrderNumber} containing your products.`,
        type: 'new_order'
      });

      // For Customer
      await supabase.from('notifications').insert({
        user_id: customerId,
        title: 'Order Placed Successfully',
        message: `Your order ${uniqueOrderNumber} has been placed.`,
        type: 'order_placed'
      });

      createdOrders.push(order);
    }

    // 3. Clear customer's cart
    await supabase
      .from('cart_items')
      .delete()
      .eq('customer_id', customerId);

    // 4. Handle Payment Flow
    if (paymentMethod === 'COD') {
      // Send Email Notifications Immediately for COD
      for (const order of createdOrders) {
        const emailDetails = await getEmailOrderDetails(order.id);
        if (emailDetails) {
          await sendCustomerOrderPlaced(emailDetails);
          await sendAdminOrderNotification(emailDetails);
        }
      }

      res.status(201).json({
        message: 'Order placed successfully using COD.',
        orders: createdOrders.map(o => o.order_number),
        paymentMethod: 'COD'
      });
    } else {
      // Online Payment integration (Razorpay)
      if (razorpay) {
        // Create a single consolidated Razorpay order representing the overall total of all split orders
        const options = {
          amount: Math.round(overallTotal * 100), // in paise
          currency: 'INR',
          receipt: `receipt_${createdOrders[0].id.substring(0, 8)}`,
        };

        const razorpayOrder = await razorpay.orders.create(options);

        // Associate this Razorpay Order ID with each created order using the payments table
        for (const order of createdOrders) {
          await supabase.from('payments').insert({
            order_id: order.id,
            payment_gateway: 'razorpay',
            transaction_id: razorpayOrder.id,
            amount: order.total_amount,
            status: 'pending'
          });
        }

        res.status(200).json({
          paymentMethod: 'online',
          razorpayOrderId: razorpayOrder.id,
          amount: options.amount,
          currency: 'INR',
          key: razorpayKeyId,
          orders: createdOrders.map(o => ({ id: o.id, number: o.order_number }))
        });
      } else {
        // Mock Online Payment Sandbox Mode
        const mockTransactionId = `pay_mock_${Date.now()}`;
        for (const order of createdOrders) {
          await supabase.from('payments').insert({
            order_id: order.id,
            payment_gateway: 'razorpay_mock',
            transaction_id: mockTransactionId,
            amount: order.total_amount,
            status: 'pending'
          });
        }

        res.status(200).json({
          paymentMethod: 'online_mock',
          razorpayOrderId: mockTransactionId,
          amount: Math.round(overallTotal * 100),
          currency: 'INR',
          key: 'rzp_test_mockkey',
          orders: createdOrders.map(o => ({ id: o.id, number: o.order_number }))
        });
      }
    }
  } catch (error: any) {
    console.error('❌ Checkout Error:', error);
    res.status(500).json({ error: error.message || 'An internal error occurred during checkout.' });
  }
});

/**
 * POST /api/orders/update-status
 * Restrict updates to Order Owner (Farmer) or Admin
 */
router.post('/update-status', async (req: Request, res: Response): Promise<void> => {
  const { orderId, status, rejectionReason, userId } = req.body;

  if (!orderId || !status || !userId) {
    res.status(400).json({ error: 'Missing orderId, status, or userId parameters.' });
    return;
  }

  const validStatuses = ['pending', 'accepted', 'rejected', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: 'Invalid order status value.' });
    return;
  }

  try {
    // 1. Authorization: Fetch order details and check if user is the farmer or admin
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderErr || !order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const { data: userProfile, error: profileErr } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (profileErr || !userProfile) {
      res.status(403).json({ error: 'Unauthorized. User profile check failed.' });
      return;
    }

    const isFarmer = order.farmer_id === userId && userProfile.role === 'farmer';
    const isAdmin = userProfile.role === 'admin';

    if (!isFarmer && !isAdmin) {
      res.status(403).json({ error: 'You are not authorized to update this order.' });
      return;
    }

    // 2. Perform database update
    const updateData: any = { 
      order_status: status,
      updated_at: new Date().toISOString()
    };

    if (status === 'rejected' && rejectionReason) {
      updateData.rejection_reason = rejectionReason;
    }

    const { error: updateErr } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', orderId);

    if (updateErr) {
      res.status(500).json({ error: `Failed to update status: ${updateErr.message}` });
      return;
    }

    // 3. Handle specific status transition logic (e.g. stock restoration if rejected/cancelled)
    if (status === 'rejected' || status === 'cancelled') {
      // Fetch order items to restore stock
      const { data: items } = await supabase
        .from('order_items')
        .select('product_id, quantity')
        .eq('order_id', orderId);
      
      if (items) {
        for (const item of items) {
          // Fetch current stock
          const { data: product } = await supabase
            .from('products')
            .select('stock_quantity')
            .eq('id', item.product_id)
            .single();
          
          if (product) {
            await supabase
              .from('products')
              .update({ stock_quantity: Number(product.stock_quantity) + Number(item.quantity) })
              .eq('id', item.product_id);
          }
        }
      }
    }

    // 4. Send Notifications & Emails
    // Create customer notification
    await supabase.from('notifications').insert({
      user_id: order.customer_id,
      title: `Order Status Update`,
      message: `Your order ${order.order_number} has been ${status}.`,
      type: `order_${status}`
    });

    const emailDetails = await getEmailOrderDetails(orderId);
    if (emailDetails) {
      await sendCustomerOrderStatusUpdate(emailDetails, status);
    }

    res.status(200).json({ 
      message: `Order status successfully updated to ${status}.`,
      orderId,
      status 
    });
  } catch (error: any) {
    console.error('❌ Status Update Error:', error);
    res.status(500).json({ error: error.message || 'An internal error occurred.' });
  }
});

export default router;
