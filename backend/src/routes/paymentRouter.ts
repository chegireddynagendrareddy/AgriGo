import { Router, Request, Response } from 'express';
import { supabase } from '../server';
import crypto from 'crypto';
import { sendAdminOrderNotification, sendCustomerOrderPlaced, sendCustomerPaymentStatus, EmailOrderDetails } from '../services/emailService';

const router = Router();

const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || '';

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
 * POST /api/payments/verify
 * Cryptographically verify payments and update orders status
 */
router.post('/verify', async (req: Request, res: Response): Promise<void> => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, isMock } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id) {
    res.status(400).json({ error: 'Missing payment signature verification arguments.' });
    return;
  }

  try {
    let isValidSignature = false;

    if (isMock || !razorpayKeySecret) {
      // Mock Sandbox Verification Mode
      console.log('⚡ Verifying payment in Mock Sandbox Mode.');
      isValidSignature = true;
    } else {
      // Real Razorpay Hashing verification
      const body = razorpay_order_id + '|' + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac('sha256', razorpayKeySecret)
        .update(body.toString())
        .digest('hex');

      isValidSignature = expectedSignature === razorpay_signature;
    }

    if (isValidSignature) {
      // 1. Retrieve all pending payment records matching the transaction/order ID
      const { data: payments, error: payErr } = await supabase
        .from('payments')
        .select('*')
        .eq('transaction_id', razorpay_order_id);

      if (payErr || !payments || payments.length === 0) {
        res.status(404).json({ error: 'No matching payment records found in database.' });
        return;
      }

      // 2. Loop through and update payment & order states
      for (const payment of payments) {
        // Update payment table status
        await supabase
          .from('payments')
          .update({ status: 'paid' })
          .eq('id', payment.id);

        // Update associated orders to 'paid'
        await supabase
          .from('orders')
          .update({ payment_status: 'paid' })
          .eq('id', payment.order_id);

        // Send notifications
        const emailDetails = await getEmailOrderDetails(payment.order_id);
        if (emailDetails) {
          // Update details with correct payment_status before email
          emailDetails.paymentStatus = 'paid';
          
          await sendCustomerOrderPlaced(emailDetails);
          await sendCustomerPaymentStatus(emailDetails, true);
          await sendAdminOrderNotification(emailDetails);
        }

        // Notify customer in-app
        const { data: orderObj } = await supabase
          .from('orders')
          .select('customer_id, order_number')
          .eq('id', payment.order_id)
          .single();
        
        if (orderObj) {
          await supabase.from('notifications').insert({
            user_id: orderObj.customer_id,
            title: 'Payment Successful',
            message: `Your payment for order ${orderObj.order_number} has been received.`,
            type: 'payment_success'
          });
        }
      }

      res.status(200).json({ status: 'success', message: 'Payment successfully verified and recorded.' });
    } else {
      // Payment signature is invalid
      console.error('❌ Razorpay signature verification failed!');
      
      // Mark matching payment records as failed
      const { data: payments } = await supabase
        .from('payments')
        .select('*')
        .eq('transaction_id', razorpay_order_id);

      if (payments) {
        for (const payment of payments) {
          await supabase
            .from('payments')
            .update({ status: 'failed' })
            .eq('id', payment.id);

          await supabase
            .from('orders')
            .update({ payment_status: 'failed' })
            .eq('id', payment.order_id);

          const emailDetails = await getEmailOrderDetails(payment.order_id);
          if (emailDetails) {
            emailDetails.paymentStatus = 'failed';
            await sendCustomerPaymentStatus(emailDetails, false);
          }
        }
      }

      res.status(400).json({ status: 'failed', error: 'Cryptographic verification failed.' });
    }
  } catch (error: any) {
    console.error('❌ Payment Verification Error:', error);
    res.status(500).json({ error: error.message || 'An internal error occurred.' });
  }
});

export default router;
