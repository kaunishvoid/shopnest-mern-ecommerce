import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

let razorpayClient = null;
if (env.razorpay.configured) {
  razorpayClient = new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret
  });
}

export function getRazorpayMode() {
  if (!env.razorpay.configured) return 'demo';
  return env.razorpay.isTestKey ? 'razorpay-test' : 'razorpay-live';
}

export async function createGatewayOrder({ amountInPaise, receipt }) {
  if (razorpayClient) {
    const order = await razorpayClient.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt
    });
    return {
      mode: 'razorpay',
      keyId: env.razorpay.keyId,
      razorpayOrderId: order.id,
      amount: order.amount,
      currency: order.currency
    };
  }

  return {
    mode: 'demo',
    keyId: null,
    razorpayOrderId: `order_demo_${crypto.randomBytes(8).toString('hex')}`,
    amount: amountInPaise,
    currency: 'INR'
  };
}

export function computeGatewaySignature({ razorpayOrderId, razorpayPaymentId, mode }) {
  const secret =
    mode === 'razorpay' ? env.razorpay.keySecret : env.razorpay.demoPaymentSecret;
  return crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
}

export function verifyGatewaySignature({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  mode
}) {
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }
  const expected = computeGatewaySignature({
    razorpayOrderId,
    razorpayPaymentId,
    mode
  });
  const providedBuf = Buffer.from(String(razorpaySignature), 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export function authorizeDemoPayment(razorpayOrderId) {
  if (env.razorpay.configured) {
    throw new AppError(
      'Demo payment authorization is disabled when Razorpay credentials are configured',
      403
    );
  }
  const razorpayPaymentId = `pay_demo_${crypto.randomBytes(8).toString('hex')}`;
  const razorpaySignature = computeGatewaySignature({
    razorpayOrderId,
    razorpayPaymentId,
    mode: 'demo'
  });
  return {
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: razorpayPaymentId,
    razorpay_signature: razorpaySignature
  };
}
