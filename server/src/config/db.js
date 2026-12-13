import mongoose from 'mongoose';
import { env } from '../config/env.js';

let activeStorageMode = env.isMongoConfigured ? 'mongodb' : 'local-demo';

export async function connectDatabase() {
  if (env.isMongoConfigured) {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 8000
    });
    activeStorageMode = 'mongodb';
    console.log('[db] Connected to MongoDB');
    return activeStorageMode;
  }

  if (!env.isDemoStorage) {
    throw new Error('MONGO_URI is required when DEMO_MODE=false.');
  }

  activeStorageMode = 'local-demo';
  console.log(`[db] Running in Local Demo Mode (JSON persistence at ${env.demoDataDir})`);
  return activeStorageMode;
}

export async function disconnectDatabase() {
  if (activeStorageMode === 'mongodb' && mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getStorageMode() {
  return activeStorageMode;
}
