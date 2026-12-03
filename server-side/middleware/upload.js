import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '../public/uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.memoryStorage();

const generalFileFilter = (req, file, cb) => {
  const allowedExt = /\.(jpeg|jpg|png|gif|webp|avif|svg|pdf|ai|eps|psd|zip)$/i;
  const allowedMime = /(jpeg|jpg|png|gif|webp|avif|svg|pdf|postscript|photoshop|zip|octet-stream)/i;
  const extOk = allowedExt.test(path.extname(file.originalname));
  const mimeOk = allowedMime.test(file.mimetype);

  if (extOk || mimeOk) {
    return cb(null, true);
  }
  return cb(
    new Error('Only image and print artwork files (JPG, PNG, WEBP, PDF, AI, EPS, PSD, SVG, ZIP) are allowed.')
  );
};

const imageFileFilter = (req, file, cb) => {
  const allowedExt = /\.(jpeg|jpg|jfif|png|gif|webp|avif|svg)$/i;
  const allowedMime = /^image\/(jpeg|jpg|pjpeg|png|x-png|gif|webp|avif|svg\+xml)$/i;
  const extOk = allowedExt.test(path.extname(file.originalname || ''));
  const mimeOk =
    allowedMime.test(file.mimetype || '') ||
    (extOk && (!file.mimetype || file.mimetype === 'application/octet-stream'));

  if (extOk && mimeOk) {
    return cb(null, true);
  }
  return cb(new Error('Only image files (JPG, PNG, WEBP, GIF, AVIF, SVG) are allowed.'));
};

export const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: generalFileFilter
});

export const uploadImages = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: imageFileFilter
});

export const runUploadMiddleware = (middleware) => (req, res, next) => {
  middleware(req, res, (err) => {
    if (err) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 400 : 400;
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'File size exceeds the maximum allowed limit.'
          : err.message || 'File upload failed.';
      return res.status(status).json({ success: false, message });
    }
    return next();
  });
};

export const saveBufferLocally = async (file) => {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const ext = path.extname(file.originalname);
  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
  const fullPath = path.join(uploadDir, filename);
  await fs.promises.writeFile(fullPath, file.buffer);
  return `/uploads/${filename}`;
};
