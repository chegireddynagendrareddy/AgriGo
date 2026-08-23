import { Resend } from 'resend';
import dotenv from 'dotenv';

dotenv.config();

const resendApiKey = process.env.RESEND_API_KEY || '';
const resend = resendApiKey ? new Resend(resendApiKey) : null;
const ADMIN_EMAIL = 'chegireddynagendrareddy@gmail.com';

if (!resend) {
  console.warn('⚠️ RESEND_API_KEY is not set. Transactional emails will be logged to the console for development.');
}

export interface EmailOrderDetails {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: string;
  products: Array<{
    name: string;
    quantity: number;
    price: number;
    total: number;
  }>;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderDate: string;
  rejectionReason?: string;
}

/**
 * Send email using Resend, with console fallback for development.
 */
async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  if (resend) {
    try {
      const response = await resend.emails.send({
        from: 'AgriGo Marketplace <noreply@agrigo.com>', // Note: in production, this domain must be verified in Resend
        to: [to],
        subject,
        html,
      });
      console.log(`✉️ Email successfully sent to ${to}. ID: ${response.data?.id}`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to send email to ${to}:`, error);
      return false;
    }
  } else {
    console.log('\n=================== MOCK EMAIL SENT ===================');
    console.log(`TO:      ${to}`);
    console.log(`SUBJECT: ${subject}`);
    console.log('HTML CONTENT:');
    console.log(html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()); // simple text version for logging
    console.log('=======================================================\n');
    return true;
  }
}

/**
 * Email to admin when a new order is received.
 */
export async function sendAdminOrderNotification(details: EmailOrderDetails) {
  const productRows = details.products
    .map(
      (p) => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #ddd;">${p.name}</td>
      <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">${p.quantity}</td>
      <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">₹${p.price.toFixed(2)}</td>
      <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">₹${p.total.toFixed(2)}</td>
    </tr>`
    )
    .join('');

  const subject = `New AgriGo Order Received — ${details.orderNumber}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
      <h2 style="color: #2e7d32; border-bottom: 2px solid #2e7d32; padding-bottom: 10px;">New Order Notification</h2>
      <p>A new order has been placed on the AgriGo platform.</p>
      
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 6px 0; font-weight: bold; width: 140px;">Order ID:</td>
          <td style="padding: 6px 0;">${details.orderNumber}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold;">Order Date:</td>
          <td style="padding: 6px 0;">${details.orderDate}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold;">Customer Name:</td>
          <td style="padding: 6px 0;">${details.customerName}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold;">Customer Phone:</td>
          <td style="padding: 6px 0;">${details.customerPhone}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold;">Customer Email:</td>
          <td style="padding: 6px 0;">${details.customerEmail}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold; vertical-align: top;">Delivery Address:</td>
          <td style="padding: 6px 0;">${details.deliveryAddress}</td>
        </tr>
      </table>

      <h3 style="color: #333; margin-top: 20px;">Order Items</h3>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <thead>
          <tr style="background-color: #f5f5f5;">
            <th style="padding: 8px; text-align: left;">Product</th>
            <th style="padding: 8px; text-align: center;">Qty</th>
            <th style="padding: 8px; text-align: right;">Price</th>
            <th style="padding: 8px; text-align: right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${productRows}
        </tbody>
      </table>

      <div style="text-align: right; margin-bottom: 20px;">
        <p style="margin: 4px 0;">Subtotal: <strong>₹${details.subtotal.toFixed(2)}</strong></p>
        <p style="margin: 4px 0;">Delivery Fee: <strong>₹${details.deliveryFee.toFixed(2)}</strong></p>
        <h3 style="margin: 6px 0; color: #2e7d32;">Total: ₹${details.totalAmount.toFixed(2)}</h3>
      </div>

      <div style="background-color: #f9f9f9; padding: 12px; border-radius: 4px; font-size: 14px;">
        <p style="margin: 4px 0;"><strong>Payment Method:</strong> ${details.paymentMethod}</p>
        <p style="margin: 4px 0;"><strong>Payment Status:</strong> ${details.paymentStatus}</p>
      </div>

      <p style="font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 10px;">
        AgriGo Admin Notification System. From Farm to Your Door.
      </p>
    </div>
  `;

  return sendEmail({ to: ADMIN_EMAIL, subject, html });
}

/**
 * Email to customer when their order is placed.
 */
export async function sendCustomerOrderPlaced(details: EmailOrderDetails) {
  const productRows = details.products
    .map(
      (p) => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #ddd;">${p.name}</td>
      <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">${p.quantity}</td>
      <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">₹${p.price.toFixed(2)}</td>
      <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">₹${p.total.toFixed(2)}</td>
    </tr>`
    )
    .join('');

  const subject = `Your AgriGo Order Confirmed! — ${details.orderNumber}`;
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <h1 style="color: #2e7d32; margin: 0;">AgriGo</h1>
        <p style="font-style: italic; color: #666; margin: 5px 0 0 0;">"From Farm to Your Door"</p>
      </div>
      
      <h2 style="color: #2e7d32; border-bottom: 2px solid #2e7d32; padding-bottom: 10px;">Thank You for Your Order!</h2>
      <p>Hello ${details.customerName},</p>
      <p>Your order has been successfully placed. Here is your receipt and details. The farmers have been notified and will review your order shortly.</p>
      
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 6px 0; font-weight: bold; width: 140px;">Order Number:</td>
          <td style="padding: 6px 0;">${details.orderNumber}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold;">Order Date:</td>
          <td style="padding: 6px 0;">${details.orderDate}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold; vertical-align: top;">Delivery Address:</td>
          <td style="padding: 6px 0;">${details.deliveryAddress}</td>
        </tr>
      </table>

      <h3 style="color: #333;">Items Ordered</h3>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <thead>
          <tr style="background-color: #f5f5f5;">
            <th style="padding: 8px; text-align: left;">Product</th>
            <th style="padding: 8px; text-align: center;">Qty</th>
            <th style="padding: 8px; text-align: right;">Price</th>
            <th style="padding: 8px; text-align: right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${productRows}
        </tbody>
      </table>

      <div style="text-align: right; margin-bottom: 20px;">
        <p style="margin: 4px 0;">Subtotal: <strong>₹${details.subtotal.toFixed(2)}</strong></p>
        <p style="margin: 4px 0;">Delivery Fee: <strong>₹${details.deliveryFee.toFixed(2)}</strong></p>
        <h3 style="margin: 6px 0; color: #2e7d32;">Total Paid: ₹${details.totalAmount.toFixed(2)}</h3>
      </div>

      <div style="background-color: #f9f9f9; padding: 12px; border-radius: 4px; font-size: 14px;">
        <p style="margin: 4px 0;"><strong>Payment Method:</strong> ${details.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online Payment'}</p>
        <p style="margin: 4px 0;"><strong>Payment Status:</strong> ${details.paymentStatus.toUpperCase()}</p>
      </div>

      <p style="margin-top: 20px;">You can track your order status in your <a href="http://localhost:5173/customer/dashboard" style="color: #2e7d32; font-weight: bold; text-decoration: none;">AgriGo Dashboard</a>.</p>

      <p style="font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 10px;">
        Thank you for supporting local farmers!
      </p>
    </div>
  `;

  return sendEmail({ to: details.customerEmail, subject, html });
}

/**
 * Email to customer when order status is updated.
 */
export async function sendCustomerOrderStatusUpdate(details: EmailOrderDetails, status: string) {
  let statusMessage = '';
  let color = '#2e7d32';
  let subject = `AgriGo Order Status Update: ${status.toUpperCase()} — ${details.orderNumber}`;

  switch (status) {
    case 'accepted':
      statusMessage = 'Your order has been <strong>accepted</strong> by the farmer! They are preparing your fresh farm products.';
      break;
    case 'rejected':
      statusMessage = `Your order was unfortunately <strong>rejected</strong> by the farmer.<br/><strong>Reason:</strong> ${details.rejectionReason || 'No reason provided.'}<br/>Any payments made will be refunded shortly.`;
      color = '#c62828';
      break;
    case 'processing':
      statusMessage = 'Your order is currently being <strong>processed</strong> and packed for shipping.';
      break;
    case 'shipped':
      statusMessage = 'Exciting news! Your order has been <strong>shipped</strong> and is on its way to you.';
      break;
    case 'out_for_delivery':
      statusMessage = 'Your order is <strong>out for delivery</strong>! The delivery executive will arrive at your address today.';
      break;
    case 'delivered':
      statusMessage = 'Your order has been <strong>delivered</strong>! We hope you enjoy your fresh farm-direct products. Please leave a review on your dashboard!';
      break;
    case 'cancelled':
      statusMessage = 'Your order has been <strong>cancelled</strong>.';
      color = '#666';
      break;
    default:
      statusMessage = `Your order status has been updated to <strong>${status}</strong>.`;
  }

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <h1 style="color: #2e7d32; margin: 0;">AgriGo</h1>
        <p style="font-style: italic; color: #666; margin: 5px 0 0 0;">"From Farm to Your Door"</p>
      </div>

      <h2 style="color: ${color}; border-bottom: 2px solid ${color}; padding-bottom: 10px;">Order Status Update</h2>
      <p>Hello ${details.customerName},</p>
      
      <div style="background-color: #f9f9f9; border-left: 4px solid ${color}; padding: 15px; margin: 20px 0; border-radius: 4px;">
        <p style="margin: 0; font-size: 16px;">${statusMessage}</p>
      </div>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 6px 0; font-weight: bold; width: 140px;">Order Number:</td>
          <td style="padding: 6px 0;">${details.orderNumber}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold;">New Status:</td>
          <td style="padding: 6px 0; font-weight: bold; color: ${color};">${status.toUpperCase()}</td>
        </tr>
      </table>

      <p style="margin-top: 20px;">Track updates and write reviews in your <a href="http://localhost:5173/customer/dashboard" style="color: #2e7d32; font-weight: bold; text-decoration: none;">AgriGo Dashboard</a>.</p>

      <p style="font-size: 12px; color: #666; text-align: center; margin-top: 30px; border-top: 1px solid #eee; padding-top: 10px;">
        Support Local Farmers. Live Healthy.
      </p>
    </div>
  `;

  return sendEmail({ to: details.customerEmail, subject, html });
}

/**
 * Email to customer when online payment succeeds.
 */
export async function sendCustomerPaymentStatus(details: EmailOrderDetails, success: boolean) {
  const subject = success 
    ? `AgriGo Payment Successful — ${details.orderNumber}`
    : `AgriGo Payment Failed — ${details.orderNumber}`;
  
  const title = success ? 'Payment Successful' : 'Payment Failed';
  const color = success ? '#2e7d32' : '#c62828';
  
  const message = success
    ? 'Thank you! Your payment was processed successfully. The farmer is preparing your order.'
    : 'Unfortunately, your payment attempt failed. You can retry paying from your dashboard or change the payment method.';

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
      <h2 style="color: ${color}; border-bottom: 2px solid ${color}; padding-bottom: 10px;">${title}</h2>
      <p>Hello ${details.customerName},</p>
      <p>${message}</p>
      
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 6px 0; font-weight: bold; width: 140px;">Order Number:</td>
          <td style="padding: 6px 0;">${details.orderNumber}</td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold;">Amount:</td>
          <td style="padding: 6px 0;"><strong>₹${details.totalAmount.toFixed(2)}</strong></td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-weight: bold;">Status:</td>
          <td style="padding: 6px 0; font-weight: bold; color: ${color};">${success ? 'SUCCESS/PAID' : 'FAILED'}</td>
        </tr>
      </table>

      <p style="margin-top: 20px;">For questions or order management, visit your <a href="http://localhost:5173/customer/dashboard" style="color: #2e7d32; font-weight: bold; text-decoration: none;">AgriGo Dashboard</a>.</p>
    </div>
  `;

  return sendEmail({ to: details.customerEmail, subject, html });
}
