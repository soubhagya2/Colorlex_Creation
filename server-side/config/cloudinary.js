import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const ALLOWED_FOLDERS = new Set([
  'products',
  'trending-designs',
  'categories',
  'cms',
  'proofs',
  'artwork',
  'uploads'
]);

const isRealEnvValue = (val) =>
  Boolean(val && typeof val === 'string' && val.trim() && !val.includes('your_'));

export const isCloudinaryConfigured = () =>
  isRealEnvValue(process.env.CLOUDINARY_CLOUD_NAME) &&
  isRealEnvValue(process.env.CLOUDINARY_API_KEY) &&
  isRealEnvValue(process.env.CLOUDINARY_API_SECRET);

export const getCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
  });
  return cloudinary;
};

export const sanitizeFolder = (folder) => {
  const clean = String(folder || 'uploads')
    .trim()
    .toLowerCase()
    .replace(/^colorlex\//, '')
    .replace(/[^a-z0-9_-]/g, '');
  return ALLOWED_FOLDERS.has(clean) ? `colorlex/${clean}` : 'colorlex/uploads';
};

export const uploadBufferToCloudinary = (buffer, options = {}) => {
  const cld = getCloudinary();
  const folder = sanitizeFolder(options.folder);
  const resourceType = options.resourceType || 'auto';

  return new Promise((resolve, reject) => {
    const stream = cld.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        use_filename: true,
        unique_filename: true
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
};
