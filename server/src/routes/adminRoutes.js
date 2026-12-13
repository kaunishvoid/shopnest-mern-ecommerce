import { Router } from 'express';
import {
  createAdminProduct,
  deleteAdminProduct,
  getSummary,
  listAdminOrders,
  listAdminProducts,
  listAdminUsers,
  updateAdminOrderStatus,
  updateAdminProduct,
  updateAdminUser,
  uploadImage
} from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { uploadSingleImage } from '../middleware/upload.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/summary', getSummary);

router.get('/products', listAdminProducts);
router.post('/products', createAdminProduct);
router.put('/products/:id', updateAdminProduct);
router.delete('/products/:id', deleteAdminProduct);

router.post('/uploads', uploadSingleImage, uploadImage);

router.get('/orders', listAdminOrders);
router.patch('/orders/:id/status', updateAdminOrderStatus);

router.get('/users', listAdminUsers);
router.patch('/users/:id', updateAdminUser);

export default router;
