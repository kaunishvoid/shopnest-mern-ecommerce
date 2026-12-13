import { Router } from 'express';
import { getProduct, listProducts } from '../controllers/productController.js';

const router = Router();

router.get('/', listProducts);
router.get('/:idOrSlug', getProduct);

export default router;
