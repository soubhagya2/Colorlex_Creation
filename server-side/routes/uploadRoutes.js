import express from 'express';
import {
  upload,
  uploadImages,
  runUploadMiddleware,
  saveBufferLocally
} from '../middleware/upload.js';
import { protect, staffOrAdmin } from '../middleware/auth.js';
import {
  isCloudinaryConfigured,
  uploadBufferToCloudinary
} from '../config/cloudinary.js';
import { optimizeCloudinaryUrl } from '../utils/cloudinaryUrl.js';

const router = express.Router();

// General single-file upload (artwork or image) — uploads to Cloudinary when configured
router.post('/', runUploadMiddleware(upload.single('file')), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file was uploaded' });
  }

  try {
    const folder = req.query.folder || req.body?.folder || 'uploads';

    if (isCloudinaryConfigured()) {
      const result = await uploadBufferToCloudinary(req.file.buffer, {
        folder,
        resourceType: 'auto'
      });

      const optimizedUrl =
        result.resource_type === 'image'
          ? optimizeCloudinaryUrl(result.secure_url, { maxWidth: 1600 })
          : result.secure_url;

      return res.json({
        success: true,
        storage: 'cloudinary',
        message: 'File uploaded successfully to Cloudinary',
        fileUrl: optimizedUrl,
        url: optimizedUrl,
        rawUrl: result.secure_url,
        publicId: result.public_id,
        originalName: req.file.originalname,
        size: req.file.size
      });
    }

    const fileUrl = await saveBufferLocally(req.file);
    return res.json({
      success: true,
      storage: 'local',
      message: 'File uploaded locally',
      fileUrl,
      url: fileUrl,
      originalName: req.file.originalname,
      size: req.file.size
    });
  } catch (error) {
    console.error('Upload error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to upload file'
    });
  }
});

// Admin / Staff multi-image upload directly to Cloudinary
router.post(
  '/images',
  protect,
  staffOrAdmin,
  runUploadMiddleware(
    uploadImages.fields([
      { name: 'images', maxCount: 10 },
      { name: 'image', maxCount: 1 },
      { name: 'file', maxCount: 1 }
    ])
  ),
  async (req, res) => {
    const files = [
      ...(req.files?.images || []),
      ...(req.files?.image || []),
      ...(req.files?.file || [])
    ];

    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one image file to upload'
      });
    }

    if (!isCloudinaryConfigured()) {
      return res.status(500).json({
        success: false,
        message:
          'Cloudinary credentials are not configured on the server. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
      });
    }

    try {
      const folder = req.query.folder || req.body?.folder || 'products';
      const uploaded = await Promise.all(
        files.map(async (file) => {
          const result = await uploadBufferToCloudinary(file.buffer, {
            folder,
            resourceType: 'image'
          });
          const optimizedUrl = optimizeCloudinaryUrl(result.secure_url, { maxWidth: 1600 });
          return {
            url: optimizedUrl,
            rawUrl: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            originalName: file.originalname,
            size: file.size
          };
        })
      );

      return res.json({
        success: true,
        storage: 'cloudinary',
        message: `${uploaded.length} image${uploaded.length > 1 ? 's' : ''} uploaded to Cloudinary`,
        images: uploaded,
        urls: uploaded.map((item) => item.url),
        fileUrl: uploaded[0].url
      });
    } catch (error) {
      console.error('Cloudinary image upload error:', error);
      return res.status(500).json({
        success: false,
        message: error.message || 'Failed to upload image(s) to Cloudinary'
      });
    }
  }
);

export default router;
