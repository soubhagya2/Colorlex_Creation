/**
 * Audits and optimizes all existing Cloudinary image URLs stored in MongoDB
 * without re-uploading any assets.
 *
 * Usage:
 *   node scripts/optimizeCloudinaryUrls.js             # Dry run (prints planned changes)
 *   node scripts/optimizeCloudinaryUrls.js --apply     # Persists optimized URLs to MongoDB
 *   node scripts/optimizeCloudinaryUrls.js --validate  # HEAD-checks every image URL and reports broken paths
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import Product from '../models/Product.js';
import Category from '../models/Category.js';
import CMS from '../models/CMS.js';
import { optimizeCloudinaryUrl } from '../utils/cloudinaryUrl.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const args = new Set(process.argv.slice(2));
const APPLY = args.has('--apply');
const VALIDATE = args.has('--validate');

const BROKEN_UNSPLASH_REPLACEMENTS = {
  'photo-1569097360710-bec2da70bfe5': 'photo-1568667256549-094345857637', // envelope -> stationery
  'photo-1612838320302-4b3b3996e3a6': 'photo-1562654501-a0ccc0fc3fb1', // vinyl -> large format print
  'photo-1567604130959-7cdbb6de0e4c': 'photo-1563461660947-507ef49e9c47', // pvcSign -> signboard
  'photo-1540746122696-dab30bd63f09': 'photo-1513519245088-0e12902e5a38', // cushion -> home decor frame
  'photo-1556821840-3a63f15732ce': 'photo-1521572267360-ee0c2909d518', // hoodie -> apparel
  'photo-1558877385-da38e8e0ba76': 'photo-1519225421980-715cb0215aed'  // laserEngraving -> craft decor
};

const fixKnownBrokenUrl = (url) => {
  if (typeof url !== 'string') return url;
  if (url === '/uploads/category-default.jpg') return '';
  let updated = url;
  for (const [brokenId, replacementId] of Object.entries(BROKEN_UNSPLASH_REPLACEMENTS)) {
    if (updated.includes(brokenId)) {
      updated = updated.replaceAll(brokenId, replacementId);
    }
  }
  return updated;
};

const transformUrl = (url, maxWidth) => optimizeCloudinaryUrl(fixKnownBrokenUrl(url), { maxWidth });

const validateUrl = async (url) => {
  if (!url || !/^https?:\/\//i.test(url)) return { url, status: 'SKIP' };
  try {
    const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(10000) });
    return {
      url,
      status: res.status,
      contentType: res.headers.get('content-type') || '-',
      sizeKB: Math.round(Number(res.headers.get('content-length') || 0) / 1024)
    };
  } catch (err) {
    return { url, status: 'ERR', error: err.message };
  }
};

const main = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('MONGO_URI is not defined in server-side/.env');
    process.exit(1);
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
  console.log(`Connected to MongoDB (${APPLY ? 'APPLY MODE' : 'DRY RUN'})`);

  const allUrls = new Set();
  let updatedDocs = 0;
  let updatedUrls = 0;

  const products = await Product.find();
  for (const prod of products) {
    let changed = false;

    if (Array.isArray(prod.images)) {
      const nextImages = prod.images.map((img) => {
        const next = transformUrl(img, 1200);
        if (next) allUrls.add(next);
        if (next !== img) {
          changed = true;
          updatedUrls += 1;
        }
        return next;
      });
      if (changed) prod.images = nextImages.filter(Boolean);
    }

    if (Array.isArray(prod.trendingDesigns)) {
      for (const design of prod.trendingDesigns) {
        if (!design?.imageUrl) continue;
        const next = transformUrl(design.imageUrl, 1200);
        if (next) allUrls.add(next);
        if (next !== design.imageUrl) {
          design.imageUrl = next;
          changed = true;
          updatedUrls += 1;
        }
      }
    }

    if (changed) {
      updatedDocs += 1;
      console.log(`[Product] ${prod.slug}`);
      if (APPLY) await prod.save();
    }
  }

  const categories = await Category.find();
  for (const cat of categories) {
    if (!cat.image) continue;
    const next = transformUrl(cat.image, 600);
    if (next) allUrls.add(next);
    if (next !== cat.image) {
      updatedDocs += 1;
      updatedUrls += 1;
      console.log(`[Category] ${cat.slug}: ${cat.image} -> ${next || '(empty)'}`);
      if (APPLY) {
        cat.image = next;
        await cat.save();
      }
    }
  }

  const cmsDocs = await CMS.find();
  for (const cms of cmsDocs) {
    let changed = false;
    for (const banner of cms.banners || []) {
      if (!banner?.image) continue;
      const next = transformUrl(banner.image, 1600);
      if (next) allUrls.add(next);
      if (next !== banner.image) {
        banner.image = next;
        changed = true;
        updatedUrls += 1;
      }
    }
    if (changed) {
      updatedDocs += 1;
      console.log(`[CMS] ${cms._id}`);
      if (APPLY) await cms.save();
    }
  }

  console.log(`\nSummary: ${updatedUrls} URL(s) across ${updatedDocs} document(s) ${APPLY ? 'updated' : 'would be updated'}.`);

  if (VALIDATE) {
    const list = [...allUrls];
    console.log(`\nValidating ${list.length} unique URL(s)...`);
    const broken = [];
    for (let i = 0; i < list.length; i += 10) {
      const batch = await Promise.all(list.slice(i, i + 10).map(validateUrl));
      for (const item of batch) {
        if (item.status !== 200 && item.status !== 'SKIP') {
          broken.push(item);
        }
      }
    }
    if (broken.length === 0) {
      console.log('All URLs returned HTTP 200 OK.');
    } else {
      console.log(`Found ${broken.length} broken URL(s):`);
      console.log(JSON.stringify(broken, null, 2));
    }
  }

  await mongoose.disconnect();
};

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
