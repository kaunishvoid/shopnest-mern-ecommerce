import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '../..');
const repoRoot = path.resolve(serverRoot, '..');

// Load server/.env first, then fallback to root .env if present
for (const envPath of [path.join(serverRoot, '.env'), path.join(repoRoot, '.env')]) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

// Ephemeral fallback secret for local dev/demo ONLY if JWT_SECRET is omitted.
const ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
if (!process.env.JWT_SECRET && isProduction) {
  throw new Error('JWT_SECRET must be set in production.');
}
if (!process.env.JWT_SECRET && nodeEnv !== 'test') {
  console.warn('[env] JWT_SECRET not set; using ephemeral in-memory secret for local session.');
}

const mongoUri = (process.env.MONGO_URI || '').trim();
const demoModeEnv = (process.env.DEMO_MODE || 'true').toLowerCase() !== 'false';
const isMongoConfigured = Boolean(mongoUri);
const isDemoStorage = !isMongoConfigured && demoModeEnv;

const cloudinaryCloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
const cloudinaryApiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
const cloudinaryApiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
const isCloudinaryConfigured = Boolean(
  cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret
);

const razorpayKeyId = (process.env.RAZORPAY_KEY_ID || '').trim();
const razorpayKeySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
const isRazorpayConfigured = Boolean(razorpayKeyId && razorpayKeySecret);

// Ephemeral HMAC secret used ONLY by the built-in Razorpay demo simulator when test keys are absent
const demoPaymentSecret =
  process.env.DEMO_PAYMENT_SECRET || crypto.randomBytes(24).toString('hex');

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT) || 5000,
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').trim(),
  mongoUri,
  isMongoConfigured,
  isDemoStorage,
  demoDataDir: process.env.DEMO_DATA_DIR || path.join(serverRoot, '.demo-data'),
  uploadsDir: path.join(serverRoot, 'uploads'),
  clientDistDir: path.join(repoRoot, 'client', 'dist'),
  jwtSecret: process.env.JWT_SECRET || ephemeralDevSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cloudinary: {
    configured: isCloudinaryConfigured,
    cloudName: cloudinaryCloudName,
    apiKey: cloudinaryApiKey,
    apiSecret: cloudinaryApiSecret
  },
  razorpay: {
    configured: isRazorpayConfigured,
    keyId: razorpayKeyId,
    keySecret: razorpayKeySecret,
    isTestKey: razorpayKeyId.startsWith('rzp_test_'),
    demoPaymentSecret
  }
};
