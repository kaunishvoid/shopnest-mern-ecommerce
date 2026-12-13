import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';
import { getStorageMode } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { Address } from '../models/Address.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function generateId() {
  return crypto.randomBytes(12).toString('hex');
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeUserDoc(user, includeHash = false) {
  if (!user) return null;
  const plain = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
  if (!plain.id && plain._id) {
    plain.id = String(plain._id);
  }
  delete plain._id;
  delete plain.__v;
  if (!includeHash) {
    delete plain.passwordHash;
  }
  return plain;
}

function sanitizeOrderDoc(order, includeSignature = false) {
  if (!order) return null;
  const plain = typeof order.toJSON === 'function' ? order.toJSON() : structuredClone(order);
  if (!plain.id && plain._id) {
    plain.id = String(plain._id);
  }
  delete plain._id;
  delete plain.__v;
  if (plain.payment && !includeSignature) {
    delete plain.payment.razorpaySignature;
  }
  return plain;
}

// ============================================================
// Local JSON Demo Store (used ONLY when MONGO_URI is unset)
// ============================================================
function getDemoFile(collection) {
  fs.mkdirSync(env.demoDataDir, { recursive: true });
  return path.join(env.demoDataDir, `${collection}.json`);
}

function readCollection(collection) {
  const file = getDemoFile(collection);
  if (!fs.existsSync(file)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(file, 'utf8');
    return JSON.parse(raw || '[]');
  } catch {
    return [];
  }
}

function writeCollection(collection, items) {
  const file = getDemoFile(collection);
  fs.writeFileSync(file, JSON.stringify(items, null, 2), 'utf8');
}

function sortRecords(items, sortParam) {
  const list = [...items];
  switch (sortParam) {
    case 'price_asc':
      return list.sort((a, b) => a.price - b.price);
    case 'price_desc':
      return list.sort((a, b) => b.price - a.price);
    case 'rating':
      return list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    case 'oldest':
      return list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    case 'newest':
    default:
      return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
}

function paginateArray(items, page = 1, limit = 12) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 12));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const start = (safePage - 1) * safeLimit;
  return {
    items: items.slice(start, start + safeLimit),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages
    }
  };
}

function isMongo() {
  return getStorageMode() === 'mongodb';
}

export const store = {
  // ---------------- USERS ----------------
  async findUserByEmail(email, { includeHash = false } = {}) {
    const normalized = String(email || '').toLowerCase().trim();
    if (isMongo()) {
      const q = User.findOne({ email: normalized });
      if (includeHash) q.select('+passwordHash');
      const user = await q.exec();
      if (!user) return null;
      const obj = user.toObject();
      obj.id = String(obj._id);
      delete obj._id;
      delete obj.__v;
      if (!includeHash) delete obj.passwordHash;
      return obj;
    }

    const users = readCollection('users');
    const found = users.find((u) => u.email === normalized);
    return sanitizeUserDoc(found, includeHash);
  },

  async findUserById(id) {
    if (isMongo()) {
      const user = await User.findById(id);
      return sanitizeUserDoc(user);
    }
    const users = readCollection('users');
    const found = users.find((u) => u.id === String(id));
    return sanitizeUserDoc(found);
  },

  async createUser({ name, email, password, role = 'customer', phone = '' }) {
    const normalizedEmail = String(email || '').toLowerCase().trim();
    if (isMongo()) {
      const created = await User.create({
        name,
        email: normalizedEmail,
        passwordHash: password,
        role,
        phone
      });
      return sanitizeUserDoc(created);
    }

    const users = readCollection('users');
    if (users.some((u) => u.email === normalizedEmail)) {
      throw new AppError('An account with that email already exists', 409);
    }
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const now = new Date().toISOString();
    const record = {
      id: generateId(),
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      role,
      isActive: true,
      phone: String(phone || '').trim(),
      createdAt: now,
      updatedAt: now
    };
    users.push(record);
    writeCollection('users', users);
    return sanitizeUserDoc(record);
  },

  async verifyUserPassword(userWithHash, candidatePassword) {
    if (!userWithHash || !userWithHash.passwordHash) return false;
    return bcrypt.compare(candidatePassword, userWithHash.passwordHash);
  },

  async updateUser(id, updates) {
    const allowed = {};
    if (updates.name !== undefined) allowed.name = String(updates.name).trim();
    if (updates.phone !== undefined) allowed.phone = String(updates.phone).trim();
    if (updates.role !== undefined) allowed.role = updates.role;
    if (updates.isActive !== undefined) allowed.isActive = Boolean(updates.isActive);
    if (updates.password) {
      const salt = await bcrypt.genSalt(10);
      allowed.passwordHash = await bcrypt.hash(updates.password, salt);
    }

    if (isMongo()) {
      const updated = await User.findByIdAndUpdate(id, allowed, {
        new: true,
        runValidators: true
      });
      if (!updated) throw new AppError('User not found', 404);
      return sanitizeUserDoc(updated);
    }

    const users = readCollection('users');
    const idx = users.findIndex((u) => u.id === String(id));
    if (idx === -1) throw new AppError('User not found', 404);
    users[idx] = {
      ...users[idx],
      ...allowed,
      updatedAt: new Date().toISOString()
    };
    writeCollection('users', users);
    return sanitizeUserDoc(users[idx]);
  },

  async listUsers({ search = '', role = '', page = 1, limit = 20 } = {}) {
    if (isMongo()) {
      const filter = {};
      if (role) filter.role = role;
      if (search) {
        const rx = new RegExp(escapeRegex(search.trim()), 'i');
        filter.$or = [{ name: rx }, { email: rx }];
      }
      const safePage = Math.max(1, Number(page) || 1);
      const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
      const [docs, total] = await Promise.all([
        User.find(filter)
          .sort({ createdAt: -1 })
          .skip((safePage - 1) * safeLimit)
          .limit(safeLimit),
        User.countDocuments(filter)
      ]);
      return {
        items: docs.map((d) => sanitizeUserDoc(d)),
        pagination: {
          page: safePage,
          limit: safeLimit,
          total,
          totalPages: Math.max(1, Math.ceil(total / safeLimit))
        }
      };
    }

    let users = readCollection('users');
    if (role) users = users.filter((u) => u.role === role);
    if (search) {
      const q = search.trim().toLowerCase();
      users = users.filter(
        (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    }
    users = sortRecords(users, 'newest').map((u) => sanitizeUserDoc(u));
    return paginateArray(users, page, limit);
  },

  // ---------------- ADDRESSES ----------------
  async listAddresses(userId) {
    if (isMongo()) {
      const docs = await Address.find({ user: userId }).sort({ isDefault: -1, createdAt: -1 });
      return docs.map((d) => d.toJSON());
    }
    return readCollection('addresses')
      .filter((a) => a.user === String(userId))
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  },

  async createAddress(userId, payload) {
    if (isMongo()) {
      if (payload.isDefault) {
        await Address.updateMany({ user: userId }, { isDefault: false });
      }
      const doc = await Address.create({ ...payload, user: userId });
      return doc.toJSON();
    }

    let addresses = readCollection('addresses');
    if (payload.isDefault) {
      addresses = addresses.map((a) =>
        a.user === String(userId) ? { ...a, isDefault: false } : a
      );
    }
    const now = new Date().toISOString();
    const record = {
      id: generateId(),
      user: String(userId),
      label: payload.label || 'Home',
      fullName: payload.fullName,
      phone: payload.phone,
      street: payload.street,
      city: payload.city,
      state: payload.state,
      postalCode: payload.postalCode,
      country: payload.country || 'India',
      isDefault: Boolean(payload.isDefault),
      createdAt: now,
      updatedAt: now
    };
    addresses.push(record);
    writeCollection('addresses', addresses);
    return record;
  },

  async deleteAddress(userId, addressId) {
    if (isMongo()) {
      const deleted = await Address.findOneAndDelete({ _id: addressId, user: userId });
      if (!deleted) throw new AppError('Address not found', 404);
      return true;
    }
    const addresses = readCollection('addresses');
    const next = addresses.filter((a) => !(a.id === String(addressId) && a.user === String(userId)));
    if (next.length === addresses.length) throw new AppError('Address not found', 404);
    writeCollection('addresses', next);
    return true;
  },

  // ---------------- PRODUCTS ----------------
  async listProducts({
    search = '',
    category = '',
    featured,
    inStock,
    includeInactive = false,
    sort = 'newest',
    page = 1,
    limit = 12
  } = {}) {
    if (isMongo()) {
      const filter = {};
      if (!includeInactive) filter.isActive = true;
      if (category && category !== 'All') filter.category = category;
      if (featured === true || featured === 'true') filter.featured = true;
      if (inStock === true || inStock === 'true') filter.stock = { $gt: 0 };
      if (search) {
        const rx = new RegExp(escapeRegex(search.trim()), 'i');
        filter.$or = [{ name: rx }, { shortDescription: rx }, { description: rx }, { category: rx }];
      }

      const sortMap = {
        price_asc: { price: 1 },
        price_desc: { price: -1 },
        rating: { rating: -1, reviewCount: -1 },
        oldest: { createdAt: 1 },
        newest: { createdAt: -1 }
      };
      const safePage = Math.max(1, Number(page) || 1);
      const safeLimit = Math.min(100, Math.max(1, Number(limit) || 12));
      const [docs, total] = await Promise.all([
        Product.find(filter)
          .sort(sortMap[sort] || sortMap.newest)
          .skip((safePage - 1) * safeLimit)
          .limit(safeLimit),
        Product.countDocuments(filter)
      ]);
      return {
        items: docs.map((d) => d.toJSON()),
        pagination: {
          page: safePage,
          limit: safeLimit,
          total,
          totalPages: Math.max(1, Math.ceil(total / safeLimit))
        }
      };
    }

    let products = readCollection('products');
    if (!includeInactive) products = products.filter((p) => p.isActive !== false);
    if (category && category !== 'All') products = products.filter((p) => p.category === category);
    if (featured === true || featured === 'true') products = products.filter((p) => p.featured);
    if (inStock === true || inStock === 'true') products = products.filter((p) => p.stock > 0);
    if (search) {
      const q = search.trim().toLowerCase();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.shortDescription || '').toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }
    products = sortRecords(products, sort);
    return paginateArray(products, page, limit);
  },

  async findProductByIdOrSlug(idOrSlug) {
    const val = String(idOrSlug || '').trim();
    if (isMongo()) {
      const isObjectId = /^[0-9a-fA-F]{24}$/.test(val);
      const doc = isObjectId
        ? await Product.findOne({ $or: [{ _id: val }, { slug: val.toLowerCase() }] })
        : await Product.findOne({ slug: val.toLowerCase() });
      return doc ? doc.toJSON() : null;
    }

    const products = readCollection('products');
    return products.find((p) => p.id === val || p.slug === val.toLowerCase()) || null;
  },

  async createProduct(payload) {
    const baseSlug = slugify(payload.slug || payload.name);
    if (isMongo()) {
      let finalSlug = baseSlug;
      const existing = await Product.findOne({ slug: finalSlug });
      if (existing) {
        finalSlug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
      }
      const doc = await Product.create({ ...payload, slug: finalSlug });
      return doc.toJSON();
    }

    const products = readCollection('products');
    let finalSlug = baseSlug;
    if (products.some((p) => p.slug === finalSlug)) {
      finalSlug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
    }
    const now = new Date().toISOString();
    const record = {
      id: generateId(),
      name: payload.name,
      slug: finalSlug,
      shortDescription: payload.shortDescription || '',
      description: payload.description,
      category: payload.category,
      price: Number(payload.price),
      compareAtPrice: payload.compareAtPrice ? Number(payload.compareAtPrice) : null,
      stock: Number(payload.stock ?? 0),
      sku: payload.sku || `SN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      images: payload.images || [],
      featured: Boolean(payload.featured),
      rating: Number(payload.rating ?? 4.7),
      reviewCount: Number(payload.reviewCount ?? 0),
      specs: payload.specs || [],
      isActive: payload.isActive !== false,
      createdAt: now,
      updatedAt: now
    };
    products.push(record);
    writeCollection('products', products);
    return record;
  },

  async updateProduct(id, updates) {
    if (isMongo()) {
      const doc = await Product.findByIdAndUpdate(id, updates, {
        new: true,
        runValidators: true
      });
      if (!doc) throw new AppError('Product not found', 404);
      return doc.toJSON();
    }

    const products = readCollection('products');
    const idx = products.findIndex((p) => p.id === String(id));
    if (idx === -1) throw new AppError('Product not found', 404);
    products[idx] = {
      ...products[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    writeCollection('products', products);
    return products[idx];
  },

  async deleteProduct(id) {
    if (isMongo()) {
      const deleted = await Product.findByIdAndDelete(id);
      if (!deleted) throw new AppError('Product not found', 404);
      return true;
    }

    const products = readCollection('products');
    const next = products.filter((p) => p.id !== String(id));
    if (next.length === products.length) throw new AppError('Product not found', 404);
    writeCollection('products', next);
    return true;
  },

  async decrementProductStock(items) {
    if (isMongo()) {
      const decremented = [];
      try {
        for (const item of items) {
          const updated = await Product.findOneAndUpdate(
            { _id: item.product, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } },
            { new: true }
          );
          if (!updated) {
            throw new AppError(`Insufficient stock for ${item.name}`, 409);
          }
          decremented.push(item);
        }
      } catch (err) {
        // Roll back any already-decremented items if a later item failed
        for (const prev of decremented) {
          await Product.findByIdAndUpdate(prev.product, { $inc: { stock: prev.quantity } });
        }
        throw err;
      }
      return true;
    }

    const products = readCollection('products');
    for (const item of items) {
      const prod = products.find((p) => p.id === String(item.product));
      if (!prod || prod.stock < item.quantity) {
        throw new AppError(`Insufficient stock for ${item.name}`, 409);
      }
    }
    for (const item of items) {
      const prod = products.find((p) => p.id === String(item.product));
      prod.stock -= item.quantity;
      prod.updatedAt = new Date().toISOString();
    }
    writeCollection('products', products);
    return true;
  },

  async seedProducts(seedList) {
    if (isMongo()) {
      let inserted = 0;
      for (const item of seedList) {
        const exists = await Product.findOne({ slug: item.slug });
        if (!exists) {
          await Product.create(item);
          inserted += 1;
        }
      }
      return inserted;
    }

    const products = readCollection('products');
    let inserted = 0;
    const now = new Date().toISOString();
    for (const item of seedList) {
      if (!products.some((p) => p.slug === item.slug)) {
        products.push({
          id: generateId(),
          ...item,
          isActive: true,
          createdAt: now,
          updatedAt: now
        });
        inserted += 1;
      }
    }
    if (inserted > 0) writeCollection('products', products);
    return inserted;
  },

  // ---------------- ORDERS ----------------
  async createOrder(payload) {
    const orderNumber = `SN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    if (isMongo()) {
      const doc = await Order.create({
        ...payload,
        orderNumber,
        statusHistory: [
          {
            status: payload.status || 'pending_payment',
            note: 'Order created awaiting payment confirmation',
            updatedAt: new Date()
          }
        ]
      });
      return sanitizeOrderDoc(doc);
    }

    const orders = readCollection('orders');
    const now = new Date().toISOString();
    const record = {
      id: generateId(),
      orderNumber,
      user: String(payload.user),
      items: payload.items.map((item) => ({
        ...item,
        product: String(item.product)
      })),
      shippingAddress: payload.shippingAddress,
      subtotal: payload.subtotal,
      shippingFee: payload.shippingFee,
      tax: payload.tax || 0,
      total: payload.total,
      status: payload.status || 'pending_payment',
      payment: payload.payment,
      statusHistory: [
        {
          status: payload.status || 'pending_payment',
          note: 'Order created awaiting payment confirmation',
          updatedAt: now
        }
      ],
      createdAt: now,
      updatedAt: now
    };
    orders.push(record);
    writeCollection('orders', orders);
    return sanitizeOrderDoc(record);
  },

  async findOrderById(orderId) {
    if (isMongo()) {
      const doc = await Order.findById(orderId).populate('user', 'name email');
      return sanitizeOrderDoc(doc);
    }
    const orders = readCollection('orders');
    const order = orders.find((o) => o.id === String(orderId) || o.orderNumber === String(orderId));
    if (!order) return null;
    const users = readCollection('users');
    const u = users.find((usr) => usr.id === order.user);
    return sanitizeOrderDoc({
      ...order,
      user: u ? { id: u.id, name: u.name, email: u.email } : order.user
    });
  },

  async findOrderByGatewayOrderId(razorpayOrderId) {
    if (isMongo()) {
      const doc = await Order.findOne({ 'payment.razorpayOrderId': razorpayOrderId });
      return sanitizeOrderDoc(doc);
    }
    const orders = readCollection('orders');
    const found = orders.find((o) => o.payment?.razorpayOrderId === razorpayOrderId);
    return sanitizeOrderDoc(found);
  },

  async listOrders({ userId = '', status = '', search = '', page = 1, limit = 15 } = {}) {
    if (isMongo()) {
      const filter = {};
      if (userId) filter.user = userId;
      if (status && status !== 'all') filter.status = status;
      if (search) {
        const rx = new RegExp(escapeRegex(search.trim()), 'i');
        filter.$or = [
          { orderNumber: rx },
          { 'shippingAddress.fullName': rx },
          { 'payment.razorpayOrderId': rx }
        ];
      }
      const safePage = Math.max(1, Number(page) || 1);
      const safeLimit = Math.min(100, Math.max(1, Number(limit) || 15));
      const [docs, total] = await Promise.all([
        Order.find(filter)
          .populate('user', 'name email')
          .sort({ createdAt: -1 })
          .skip((safePage - 1) * safeLimit)
          .limit(safeLimit),
        Order.countDocuments(filter)
      ]);
      return {
        items: docs.map((d) => sanitizeOrderDoc(d)),
        pagination: {
          page: safePage,
          limit: safeLimit,
          total,
          totalPages: Math.max(1, Math.ceil(total / safeLimit))
        }
      };
    }

    let orders = readCollection('orders');
    const users = readCollection('users');
    if (userId) orders = orders.filter((o) => o.user === String(userId));
    if (status && status !== 'all') orders = orders.filter((o) => o.status === status);
    if (search) {
      const q = search.trim().toLowerCase();
      orders = orders.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(q) ||
          (o.shippingAddress?.fullName || '').toLowerCase().includes(q)
      );
    }
    orders = sortRecords(orders, 'newest').map((o) => {
      const u = users.find((usr) => usr.id === o.user);
      return sanitizeOrderDoc({
        ...o,
        user: u ? { id: u.id, name: u.name, email: u.email } : o.user
      });
    });
    return paginateArray(orders, page, limit);
  },

  async updateOrderPayment(orderId, { status, paymentUpdates, note = '' }) {
    if (isMongo()) {
      const order = await Order.findById(orderId);
      if (!order) throw new AppError('Order not found', 404);
      order.status = status;
      order.payment = { ...order.payment.toObject(), ...paymentUpdates };
      order.statusHistory.push({
        status,
        note: note || `Order status updated to ${status}`,
        updatedAt: new Date()
      });
      await order.save();
      return sanitizeOrderDoc(order);
    }

    const orders = readCollection('orders');
    const idx = orders.findIndex((o) => o.id === String(orderId));
    if (idx === -1) throw new AppError('Order not found', 404);
    const now = new Date().toISOString();
    orders[idx].status = status;
    orders[idx].payment = { ...orders[idx].payment, ...paymentUpdates };
    orders[idx].statusHistory = [
      ...(orders[idx].statusHistory || []),
      { status, note: note || `Order status updated to ${status}`, updatedAt: now }
    ];
    orders[idx].updatedAt = now;
    writeCollection('orders', orders);
    return sanitizeOrderDoc(orders[idx]);
  },

  async updateOrderStatus(orderId, status, note = '') {
    if (isMongo()) {
      const order = await Order.findById(orderId).populate('user', 'name email');
      if (!order) throw new AppError('Order not found', 404);
      order.status = status;
      order.statusHistory.push({
        status,
        note: note || `Status updated to ${status}`,
        updatedAt: new Date()
      });
      await order.save();
      return sanitizeOrderDoc(order);
    }

    const orders = readCollection('orders');
    const idx = orders.findIndex((o) => o.id === String(orderId));
    if (idx === -1) throw new AppError('Order not found', 404);
    const now = new Date().toISOString();
    orders[idx].status = status;
    orders[idx].statusHistory = [
      ...(orders[idx].statusHistory || []),
      { status, note: note || `Status updated to ${status}`, updatedAt: now }
    ];
    orders[idx].updatedAt = now;
    writeCollection('orders', orders);
    return this.findOrderById(orderId);
  },

  // ---------------- ADMIN STATS ----------------
  async getAdminSummary() {
    if (isMongo()) {
      const [userCount, productCount, lowStockCount, ordersAgg, recentOrders] = await Promise.all([
        User.countDocuments({}),
        Product.countDocuments({}),
        Product.countDocuments({ stock: { $lte: 5 } }),
        Order.aggregate([
          {
            $group: {
              _id: null,
              totalOrders: { $sum: 1 },
              paidRevenue: {
                $sum: {
                  $cond: [{ $eq: ['$payment.status', 'paid'] }, '$total', 0]
                }
              },
              paidOrders: {
                $sum: {
                  $cond: [{ $eq: ['$payment.status', 'paid'] }, 1, 0]
                }
              }
            }
          }
        ]),
        Order.find({}).populate('user', 'name email').sort({ createdAt: -1 }).limit(5)
      ]);
      const agg = ordersAgg[0] || { totalOrders: 0, paidRevenue: 0, paidOrders: 0 };
      return {
        totalSales: agg.paidRevenue,
        paidOrders: agg.paidOrders,
        totalOrders: agg.totalOrders,
        totalUsers: userCount,
        totalProducts: productCount,
        lowStockProducts: lowStockCount,
        recentOrders: recentOrders.map((d) => sanitizeOrderDoc(d))
      };
    }

    const users = readCollection('users');
    const products = readCollection('products');
    const orders = readCollection('orders');
    const paidOrdersList = orders.filter((o) => o.payment?.status === 'paid');
    const totalSales = paidOrdersList.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const recentOrders = sortRecords(orders, 'newest')
      .slice(0, 5)
      .map((o) => {
        const u = users.find((usr) => usr.id === o.user);
        return sanitizeOrderDoc({
          ...o,
          user: u ? { id: u.id, name: u.name, email: u.email } : o.user
        });
      });

    return {
      totalSales,
      paidOrders: paidOrdersList.length,
      totalOrders: orders.length,
      totalUsers: users.length,
      totalProducts: products.length,
      lowStockProducts: products.filter((p) => p.stock <= 5).length,
      recentOrders
    };
  }
};
