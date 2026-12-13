import {
  ORDER_STATUSES,
  PRODUCT_CATEGORIES,
  USER_ROLES
} from '../../../shared/constants.js';
import { store } from '../data/store.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { assertValid, cleanText } from '../middleware/validate.js';
import { uploadProductImage } from '../utils/cloudinary.js';

function validateProductPayload(body, isPartial = false) {
  const errors = [];
  const data = {};

  if (!isPartial || body.name !== undefined) {
    const name = cleanText(body.name, 140);
    if (name.length < 2) errors.push('Product name must be at least 2 characters');
    data.name = name;
  }

  if (!isPartial || body.description !== undefined) {
    const description = cleanText(body.description, 4000);
    if (description.length < 10) errors.push('Description must be at least 10 characters');
    data.description = description;
  }

  if (body.shortDescription !== undefined) {
    data.shortDescription = cleanText(body.shortDescription, 220);
  }

  if (!isPartial || body.category !== undefined) {
    if (!PRODUCT_CATEGORIES.includes(body.category)) {
      errors.push(`Category must be one of: ${PRODUCT_CATEGORIES.join(', ')}`);
    }
    data.category = body.category;
  }

  if (!isPartial || body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) {
      errors.push('Valid non-negative price is required');
    }
    data.price = Math.round(price);
  }

  if (body.compareAtPrice !== undefined) {
    if (body.compareAtPrice === null || body.compareAtPrice === '') {
      data.compareAtPrice = null;
    } else {
      const cap = Number(body.compareAtPrice);
      if (!Number.isFinite(cap) || cap < 0) {
        errors.push('Compare-at price must be non-negative');
      }
      data.compareAtPrice = Math.round(cap);
    }
  }

  if (!isPartial || body.stock !== undefined) {
    const stock = Math.floor(Number(body.stock ?? 0));
    if (!Number.isFinite(stock) || stock < 0) {
      errors.push('Stock must be a non-negative integer');
    }
    data.stock = stock;
  }

  if (body.sku !== undefined && String(body.sku).trim()) {
    data.sku = cleanText(body.sku, 40).toUpperCase();
  }

  if (body.featured !== undefined) {
    data.featured = Boolean(body.featured);
  }

  if (body.isActive !== undefined) {
    data.isActive = Boolean(body.isActive);
  }

  if (body.images !== undefined) {
    if (!Array.isArray(body.images)) {
      errors.push('Images must be an array');
    } else {
      data.images = body.images
        .filter((img) => img && typeof img.url === 'string' && img.url.trim())
        .map((img) => ({
          url: img.url.trim(),
          publicId: img.publicId || null,
          alt: cleanText(img.alt || data.name || 'Product image', 120)
        }));
    }
  }

  if (body.specs !== undefined && Array.isArray(body.specs)) {
    data.specs = body.specs
      .filter((s) => s && s.label && s.value)
      .map((s) => ({
        label: cleanText(s.label, 60),
        value: cleanText(s.value, 140)
      }));
  }

  assertValid(errors);
  return data;
}

export const getSummary = asyncHandler(async (_req, res) => {
  const summary = await store.getAdminSummary();
  res.json({
    success: true,
    data: { summary }
  });
});

export const listAdminProducts = asyncHandler(async (req, res) => {
  const { search = '', category = '', sort = 'newest', page = 1, limit = 20 } = req.query;
  const result = await store.listProducts({
    search: String(search),
    category: String(category),
    includeInactive: true,
    sort: String(sort),
    page: Number(page) || 1,
    limit: Number(limit) || 20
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

export const createAdminProduct = asyncHandler(async (req, res) => {
  const payload = validateProductPayload(req.body || {}, false);
  const product = await store.createProduct(payload);
  res.status(201).json({
    success: true,
    message: 'Product created',
    data: { product }
  });
});

export const updateAdminProduct = asyncHandler(async (req, res) => {
  const payload = validateProductPayload(req.body || {}, true);
  const product = await store.updateProduct(req.params.id, payload);
  res.json({
    success: true,
    message: 'Product updated',
    data: { product }
  });
});

export const deleteAdminProduct = asyncHandler(async (req, res) => {
  await store.deleteProduct(req.params.id);
  res.json({
    success: true,
    message: 'Product deleted'
  });
});

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please attach an image file (JPEG, PNG, or WebP)', 400);
  }
  const uploaded = await uploadProductImage(req.file);
  res.status(201).json({
    success: true,
    message: 'Image uploaded',
    data: uploaded
  });
});

export const listAdminOrders = asyncHandler(async (req, res) => {
  const { search = '', status = 'all', page = 1, limit = 15 } = req.query;
  const result = await store.listOrders({
    search: String(search),
    status: String(status),
    page: Number(page) || 1,
    limit: Number(limit) || 15
  });
  res.json({
    success: true,
    data: {
      orders: result.items,
      pagination: result.pagination,
      statuses: ORDER_STATUSES
    }
  });
});

export const updateAdminOrderStatus = asyncHandler(async (req, res) => {
  const status = String(req.body?.status || '').trim();
  const note = cleanText(req.body?.note || '', 240);
  if (!ORDER_STATUSES.includes(status)) {
    throw new AppError(`Status must be one of: ${ORDER_STATUSES.join(', ')}`, 400);
  }
  const order = await store.updateOrderStatus(req.params.id, status, note);
  res.json({
    success: true,
    message: 'Order status updated',
    data: { order }
  });
});

export const listAdminUsers = asyncHandler(async (req, res) => {
  const { search = '', role = '', page = 1, limit = 20 } = req.query;
  const result = await store.listUsers({
    search: String(search),
    role: String(role),
    page: Number(page) || 1,
    limit: Number(limit) || 20
  });
  res.json({
    success: true,
    data: {
      users: result.items,
      pagination: result.pagination
    }
  });
});

export const updateAdminUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const updates = {};

  if (req.body?.role !== undefined) {
    if (!USER_ROLES.includes(req.body.role)) {
      throw new AppError('Invalid user role', 400);
    }
    if (targetId === req.user.id && req.body.role !== 'admin') {
      throw new AppError('You cannot remove your own admin role', 400);
    }
    updates.role = req.body.role;
  }

  if (req.body?.isActive !== undefined) {
    if (targetId === req.user.id && req.body.isActive === false) {
      throw new AppError('You cannot deactivate your own account', 400);
    }
    updates.isActive = Boolean(req.body.isActive);
  }

  const user = await store.updateUser(targetId, updates);
  res.json({
    success: true,
    message: 'User updated',
    data: { user }
  });
});
