import { PRODUCT_CATEGORIES } from '../../../shared/constants.js';
import { store } from '../data/store.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const listProducts = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    featured,
    inStock,
    sort = 'newest',
    page = 1,
    limit = 12
  } = req.query;

  const result = await store.listProducts({
    search: String(search),
    category: String(category),
    featured,
    inStock,
    sort: String(sort),
    page: Number(page) || 1,
    limit: Number(limit) || 12
  });

  res.json({
    success: true,
    data: {
      products: result.items,
      pagination: result.pagination,
      categories: PRODUCT_CATEGORIES
    }
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await store.findProductByIdOrSlug(req.params.idOrSlug);
  if (!product || product.isActive === false) {
    throw new AppError('Product not found', 404);
  }
  res.json({
    success: true,
    data: { product }
  });
});
