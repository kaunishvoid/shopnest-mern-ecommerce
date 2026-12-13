import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

const tempDemoDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shopnest-test-'));
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = '';
process.env.DEMO_MODE = 'true';
process.env.DEMO_DATA_DIR = tempDemoDir;
process.env.JWT_SECRET = 'test_only_jwt_secret_key_for_automated_suite_32chars';

const { createApp } = await import('../src/app.js');
const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js');
const { SEED_PRODUCTS } = await import('../src/data/seedData.js');
const { store } = await import('../src/data/store.js');

let server;
let baseUrl;
let customerToken;
let adminToken;
let firstProduct;
let createdOrderId;

async function api(pathname, options = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const body = await res.json();
  return { status: res.status, body };
}

before(async () => {
  await connectDatabase();
  await store.seedProducts(SEED_PRODUCTS);
  const app = createApp();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  fs.rmSync(tempDemoDir, { recursive: true, force: true });
});

test('Health endpoint reports status and capabilities', async () => {
  const { status, body } = await api('/health');
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.status, 'ok');
  assert.equal(body.data.storageMode, 'local-demo');
});

test('Product listing supports search, category filter, and pagination', async () => {
  const { status, body } = await api('/products?category=Workspace&limit=2&page=1');
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.products.length, 2);
  assert.ok(body.data.pagination.total >= 3);
  firstProduct = body.data.products[0];

  const detail = await api(`/products/${firstProduct.slug}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.product.id, firstProduct.id);
});

test('Customer can register, login, and retrieve profile without passwordHash', async () => {
  const reg = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Riya Sharma',
      email: 'riya@example.com',
      password: 'Password123!'
    })
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.data.user.role, 'customer');
  assert.equal(reg.body.data.user.passwordHash, undefined);
  customerToken = reg.body.data.token;

  const me = await api('/auth/me', {
    headers: { Authorization: `Bearer ${customerToken}` }
  });
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.email, 'riya@example.com');
});

test('Admin routes block unauthenticated and non-admin customer requests', async () => {
  const unauth = await api('/admin/summary');
  assert.equal(unauth.status, 401);

  const forbidden = await api('/admin/summary', {
    headers: { Authorization: `Bearer ${customerToken}` }
  });
  assert.equal(forbidden.status, 403);
});

test('Checkout creates server-priced order, rejects tampered signature, and verifies valid signature', async () => {
  const initialStock = firstProduct.stock;
  const createRes = await api('/payments/create-order', {
    method: 'POST',
    headers: { Authorization: `Bearer ${customerToken}` },
    body: JSON.stringify({
      items: [{ productId: firstProduct.id, quantity: 2 }],
      shippingAddress: {
        fullName: 'Riya Sharma',
        phone: '9876543210',
        street: '14 Park Street',
        city: 'Kolkata',
        state: 'West Bengal',
        postalCode: '700016',
        country: 'India'
      }
    })
  });
  assert.equal(createRes.status, 201);
  createdOrderId = createRes.body.data.order.id;
  const rzOrderId = createRes.body.data.paymentOrder.razorpayOrderId;
  assert.equal(createRes.body.data.order.subtotal, firstProduct.price * 2);

  // Tampered signature must be rejected
  const tampered = await api('/payments/verify', {
    method: 'POST',
    headers: { Authorization: `Bearer ${customerToken}` },
    body: JSON.stringify({
      orderId: createdOrderId,
      razorpay_order_id: rzOrderId,
      razorpay_payment_id: 'pay_tampered',
      razorpay_signature: 'invalid_hmac_signature'
    })
  });
  assert.equal(tampered.status, 400);

  // Authorize via demo gateway and verify signature
  const authPay = await api('/payments/demo-authorize', {
    method: 'POST',
    headers: { Authorization: `Bearer ${customerToken}` },
    body: JSON.stringify({ razorpayOrderId: rzOrderId, outcome: 'success' })
  });
  assert.equal(authPay.status, 200);
  assert.equal(authPay.body.data.authorized, true);

  const verified = await api('/payments/verify', {
    method: 'POST',
    headers: { Authorization: `Bearer ${customerToken}` },
    body: JSON.stringify({
      orderId: createdOrderId,
      razorpay_order_id: authPay.body.data.razorpay_order_id,
      razorpay_payment_id: authPay.body.data.razorpay_payment_id,
      razorpay_signature: authPay.body.data.razorpay_signature
    })
  });
  assert.equal(verified.status, 200);
  assert.equal(verified.body.data.order.status, 'paid');
  assert.equal(verified.body.data.order.payment.status, 'paid');

  // Stock should have decremented by 2
  const afterProd = await api(`/products/${firstProduct.id}`);
  assert.equal(afterProd.body.data.product.stock, initialStock - 2);
});

test('Admin user can access summary, create product, and update order status', async () => {
  const adminUser = await store.createUser({
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'AdminPassword123!',
    role: 'admin'
  });
  assert.equal(adminUser.role, 'admin');

  const loginRes = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'admin@example.com',
      password: 'AdminPassword123!'
    })
  });
  assert.equal(loginRes.status, 200);
  adminToken = loginRes.body.data.token;

  const summary = await api('/admin/summary', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(summary.status, 200);
  assert.equal(summary.body.data.summary.paidOrders, 1);
  assert.ok(summary.body.data.summary.totalSales > 0);

  const updateOrder = await api(`/admin/orders/${createdOrderId}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'shipped', note: 'Dispatched via BlueDart' })
  });
  assert.equal(updateOrder.status, 200);
  assert.equal(updateOrder.body.data.order.status, 'shipped');

  const createProd = await api('/admin/products', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      name: 'Studio Ceramic Tray',
      shortDescription: 'Catch-all desk valet tray',
      description: 'Hand-finished matte ceramic tray for keys, watch, and earbuds.',
      category: 'Home & Living',
      price: 1299,
      stock: 10,
      featured: false
    })
  });
  assert.equal(createProd.status, 201);
  assert.equal(createProd.body.data.product.name, 'Studio Ceramic Tray');
});
