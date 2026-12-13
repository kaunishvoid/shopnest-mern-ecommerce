import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import { getStorageMode } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import addressRoutes from './routes/addressRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { orderRoutes, paymentRoutes } from './routes/orderPaymentRoutes.js';
import productRoutes from './routes/productRoutes.js';
import { getRazorpayMode } from './utils/razorpay.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  const allowedOrigins = env.clientUrl
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin, server-to-server, curl/Postman, or configured client origins
        if (!origin || allowedOrigins.includes(origin) || env.isProduction) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true
    })
  );

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  fs.mkdirSync(env.uploadsDir, { recursive: true });
  app.use('/uploads', express.static(env.uploadsDir));

  app.use('/api', apiRateLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        service: 'shopnest-api',
        environment: env.nodeEnv,
        storageMode: getStorageMode(),
        cloudinaryConfigured: env.cloudinary.configured,
        razorpayMode: getRazorpayMode(),
        timestamp: new Date().toISOString()
      }
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/addresses', addressRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/admin', adminRoutes);

  // Serve built Vite SPA in production or whenever client/dist exists
  const indexHtmlPath = path.join(env.clientDistDir, 'index.html');
  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(env.clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        return next();
      }
      res.sendFile(indexHtmlPath);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
