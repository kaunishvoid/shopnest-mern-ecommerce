import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

if (env.cloudinary.configured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret
  });
}

const MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

export async function uploadProductImage(file) {
  if (!file || !file.buffer) {
    throw new Error('No image buffer provided');
  }

  if (env.cloudinary.configured) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'shopnest/products',
          resource_type: 'image'
        },
        (err, res) => {
          if (err) return reject(err);
          resolve(res);
        }
      );
      stream.end(file.buffer);
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      storage: 'cloudinary'
    };
  }

  fs.mkdirSync(env.uploadsDir, { recursive: true });
  const ext = MIME_EXT[file.mimetype] || '.png';
  const filename = `product-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const targetPath = path.join(env.uploadsDir, filename);
  await fs.promises.writeFile(targetPath, file.buffer);

  return {
    url: `/uploads/${filename}`,
    publicId: null,
    storage: 'local-demo'
  };
}
