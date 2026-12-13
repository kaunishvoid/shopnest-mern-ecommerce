import { Router } from 'express';
import {
  createCheckoutOrder,
  demoAuthorize,
  getOrderDetail,
  listMyOrders,
  verifyPayment
} from '../controllers/orderController.js';
import { requireAuth } from '../middleware/auth.js';

export const orderRoutes = Router();
orderRoutes.use(requireAuth);
orderRoutes.get('/mine', listMyOrders);
orderRoutes.get('/:id', getOrderDetail);

export const paymentRoutes = Router();
paymentRoutes.use(requireAuth);
paymentRoutes.post('/create-order', createCheckoutOrder);
paymentRoutes.post('/demo-authorize', demoAuthorize);
paymentRoutes.post('/verify', verifyPayment);
