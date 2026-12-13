import { calculateOrderTotals } from '../../../shared/constants.js';
import { store } from '../data/store.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { validateShippingAddress } from '../middleware/validate.js';
import {
  authorizeDemoPayment,
  createGatewayOrder,
  verifyGatewaySignature
} from '../utils/razorpay.js';

function getOrderOwnerId(order) {
  if (!order) return '';
  if (typeof order.user === 'object' && order.user !== null) {
    return String(order.user.id || order.user._id || '');
  }
  return String(order.user || '');
}

export const createCheckoutOrder = asyncHandler(async (req, res) => {
  const rawItems = req.body?.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError('Your cart is empty', 400);
  }

  const shippingAddress = validateShippingAddress(req.body?.shippingAddress);

  const verifiedItems = [];
  for (const entry of rawItems) {
    const productId = String(entry?.productId || entry?.id || '').trim();
    const quantity = Math.floor(Number(entry?.quantity) || 0);
    if (!productId || quantity < 1 || quantity > 50) {
      throw new AppError('Invalid cart item or quantity', 400);
    }

    const product = await store.findProductByIdOrSlug(productId);
    if (!product || product.isActive === false) {
      throw new AppError('One or more items in your cart are no longer available', 404);
    }
    if (product.stock < quantity) {
      throw new AppError(
        `Only ${product.stock} unit(s) left for ${product.name}`,
        409
      );
    }

    verifiedItems.push({
      product: product.id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0]?.url || '',
      price: product.price,
      quantity
    });
  }

  const totals = calculateOrderTotals(verifiedItems);
  const receipt = `rcpt_${Date.now()}_${req.user.id.slice(-6)}`;
  const gatewayOrder = await createGatewayOrder({
    amountInPaise: totals.total * 100,
    receipt
  });

  const order = await store.createOrder({
    user: req.user.id,
    items: verifiedItems,
    shippingAddress,
    subtotal: totals.subtotal,
    shippingFee: totals.shippingFee,
    tax: totals.tax,
    total: totals.total,
    status: 'pending_payment',
    payment: {
      provider: gatewayOrder.mode === 'razorpay' ? 'razorpay' : 'demo',
      status: 'pending',
      razorpayOrderId: gatewayOrder.razorpayOrderId,
      razorpayPaymentId: '',
      razorpaySignature: ''
    }
  });

  res.status(201).json({
    success: true,
    message: 'Checkout order initialized',
    data: {
      order,
      paymentOrder: gatewayOrder
    }
  });
});

export const demoAuthorize = asyncHandler(async (req, res) => {
  const razorpayOrderId = String(req.body?.razorpayOrderId || '').trim();
  const outcome = req.body?.outcome === 'failure' ? 'failure' : 'success';

  if (!razorpayOrderId) {
    throw new AppError('razorpayOrderId is required', 400);
  }

  const order = await store.findOrderByGatewayOrderId(razorpayOrderId);
  if (!order) {
    throw new AppError('Order not found for payment session', 404);
  }
  if (getOrderOwnerId(order) !== req.user.id) {
    throw new AppError('You are not authorized for this payment session', 403);
  }

  if (outcome === 'failure') {
    const failedOrder = await store.updateOrderPayment(order.id, {
      status: 'pending_payment',
      paymentUpdates: {
        status: 'failed',
        failureReason: 'Simulated card/UPI authorization declined in Demo Checkout'
      },
      note: 'Demo payment declined by user simulation'
    });
    return res.json({
      success: true,
      data: {
        authorized: false,
        order: failedOrder
      }
    });
  }

  const payload = authorizeDemoPayment(razorpayOrderId);
  res.json({
    success: true,
    data: {
      authorized: true,
      ...payload
    }
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const {
    orderId,
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: razorpayPaymentId,
    razorpay_signature: razorpaySignature
  } = req.body || {};

  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    throw new AppError('Incomplete payment verification payload', 400);
  }

  const order = await store.findOrderById(orderId);
  if (!order) {
    throw new AppError('Order not found', 404);
  }
  if (getOrderOwnerId(order) !== req.user.id && req.user.role !== 'admin') {
    throw new AppError('Not authorized to verify this order', 403);
  }

  if (order.payment?.status === 'paid') {
    return res.json({
      success: true,
      message: 'Payment already verified',
      data: { order }
    });
  }

  if (order.payment?.razorpayOrderId !== razorpayOrderId) {
    throw new AppError('Payment order mismatch', 400);
  }

  const mode = order.payment?.provider === 'razorpay' ? 'razorpay' : 'demo';
  const isValid = verifyGatewaySignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    mode
  });

  if (!isValid) {
    await store.updateOrderPayment(order.id, {
      status: 'pending_payment',
      paymentUpdates: {
        status: 'failed',
        failureReason: 'Invalid payment signature'
      },
      note: 'Payment signature verification failed'
    });
    throw new AppError('Payment signature verification failed', 400);
  }

  // Decrement inventory atomically before marking paid
  await store.decrementProductStock(order.items);

  const updatedOrder = await store.updateOrderPayment(order.id, {
    status: 'paid',
    paymentUpdates: {
      status: 'paid',
      razorpayPaymentId,
      razorpaySignature,
      paidAt: new Date().toISOString(),
      failureReason: ''
    },
    note: `Payment verified (${mode === 'razorpay' ? 'Razorpay Test' : 'Demo Gateway'})`
  });

  res.json({
    success: true,
    message: 'Payment verified and order confirmed',
    data: { order: updatedOrder }
  });
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status = '' } = req.query;
  const result = await store.listOrders({
    userId: req.user.id,
    status: String(status),
    page: Number(page) || 1,
    limit: Number(limit) || 10
  });

  res.json({
    success: true,
    data: {
      orders: result.items,
      pagination: result.pagination
    }
  });
});

export const getOrderDetail = asyncHandler(async (req, res) => {
  const order = await store.findOrderById(req.params.id);
  if (!order) {
    throw new AppError('Order not found', 404);
  }
  const ownerId = getOrderOwnerId(order);
  if (ownerId !== req.user.id && req.user.role !== 'admin') {
    throw new AppError('Not authorized to view this order', 403);
  }

  res.json({
    success: true,
    data: { order }
  });
});
