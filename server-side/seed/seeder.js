import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import User from '../models/User.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Coupon from '../models/Coupon.js';
import CMS from '../models/CMS.js';
import Order from '../models/Order.js';
import DesignRequest from '../models/DesignRequest.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

// ─── Cloudinary fetch helper ──────────────────────────────────────────────────
const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'e5gwgkw9';
const cld = (url, w = 800) =>
  `https://res.cloudinary.com/${CLOUD_NAME}/image/fetch/f_auto,q_auto,w_${w}/${encodeURIComponent(url)}`;

// ─── Stock image library ──────────────────────────────────────────────────────
const IMG = {
  visitingCard:    cld('https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=800&q=80'),
  visitingCard2:   cld('https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80'),
  letterhead:      cld('https://images.unsplash.com/photo-1568667256549-094345857637?auto=format&fit=crop&w=800&q=80'),
  envelope:        cld('https://images.unsplash.com/photo-1569097360710-bec2da70bfe5?auto=format&fit=crop&w=800&q=80'),
  idCard:          cld('https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=800&q=80'),
  certificate:     cld('https://images.unsplash.com/photo-1606761568499-6d2451b23c66?auto=format&fit=crop&w=800&q=80'),
  flyer:           cld('https://images.unsplash.com/photo-1572021335469-31706a17aaef?auto=format&fit=crop&w=800&q=80'),
  brochure:        cld('https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=800&q=80'),
  poster:          cld('https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=800&q=80'),
  standee:         cld('https://images.unsplash.com/photo-1607082349566-187342175e2f?auto=format&fit=crop&w=800&q=80'),
  invitation:      cld('https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80'),
  photoprint:      cld('https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=800&q=80'),
  canvas:          cld('https://images.unsplash.com/photo-1547826039-bfc35e0f1ea8?auto=format&fit=crop&w=800&q=80'),
  flex:            cld('https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=800&q=80'),
  vinyl:           cld('https://images.unsplash.com/photo-1612838320302-4b3b3996e3a6?auto=format&fit=crop&w=800&q=80'),
  banner:          cld('https://images.unsplash.com/photo-1562654501-a0ccc0fc3fb1?auto=format&fit=crop&w=800&q=80'),
  wallGraphics:    cld('https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80'),
  acrylicSign:     cld('https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?auto=format&fit=crop&w=800&q=80'),
  signboard:       cld('https://images.unsplash.com/photo-1563461660947-507ef49e9c47?auto=format&fit=crop&w=800&q=80'),
  ledSign:         cld('https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80'),
  pvcSign:         cld('https://images.unsplash.com/photo-1567604130959-7cdbb6de0e4c?auto=format&fit=crop&w=800&q=80'),
  sticker:         cld('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80'),
  studentId:       cld('https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80'),
  tshirt:          cld('https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80'),
  mug:             cld('https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=80'),
  cushion:         cld('https://images.unsplash.com/photo-1540746122696-dab30bd63f09?auto=format&fit=crop&w=800&q=80'),
  keychain:        cld('https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=800&q=80'),
  mobilecover:     cld('https://images.unsplash.com/photo-1601972599720-36938d4ecd31?auto=format&fit=crop&w=800&q=80'),
  hoodie:          cld('https://images.unsplash.com/photo-1556821840-3a63f15732ce?auto=format&fit=crop&w=800&q=80'),
  laserWedding:    cld('https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=800&q=80'),
  laserEngraving:  cld('https://images.unsplash.com/photo-1558877385-da38e8e0ba76?auto=format&fit=crop&w=800&q=80'),
  logoDesign:      cld('https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=800&q=80'),
  designServices:  cld('https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&w=800&q=80'),
  binding:         cld('https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=800&q=80'),
  lamination:      cld('https://images.unsplash.com/photo-1568667256549-094345857637?auto=format&fit=crop&w=800&q=80'),
};

// ─── Pricing & Turnaround Helpers ─────────────────────────────────────────────
const roundPrice = (val) => Math.max(1, Math.round(val));

/** Clean pack/unit bulk tiers always starting at minQty: 1 with valid positive unit prices */
const packBulk = (base) => [
  { minQty: 1,  discountPercentage: 0,  pricePerUnit: base },
  { minQty: 2,  discountPercentage: 10, pricePerUnit: roundPrice(base * 0.9) },
  { minQty: 5,  discountPercentage: 15, pricePerUnit: roundPrice(base * 0.85) },
  { minQty: 10, discountPercentage: 20, pricePerUnit: roundPrice(base * 0.8) },
];

const unitBulk = (base) => [
  { minQty: 1,  discountPercentage: 0,  pricePerUnit: base },
  { minQty: 5,  discountPercentage: 10, pricePerUnit: roundPrice(base * 0.9) },
  { minQty: 10, discountPercentage: 15, pricePerUnit: roundPrice(base * 0.85) },
  { minQty: 25, discountPercentage: 20, pricePerUnit: roundPrice(base * 0.8) },
];

const singleItem = (price) => [{ minQty: 1, discountPercentage: 0, pricePerUnit: price }];

const stdTurnaround = [
  { name: 'Standard (2-3 Days)', extraFee: 0, estimatedDays: '2-3 Days' },
  { name: 'Express (24 Hours)',  extraFee: 149, estimatedDays: '1 Day' },
];

const largeTurnaround = [
  { name: 'Standard (3-4 Days)', extraFee: 0, estimatedDays: '3-4 Days' },
  { name: 'Priority (48 Hours)', extraFee: 249, estimatedDays: '2 Days' },
];

const slugify = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const sku = (prefix, n) => `CLX-${prefix}-${String(n).padStart(3, '0')}`;
const opt = (name, priceModifier = 0) => ({ name, priceModifier });

// ─── Main Seeder ──────────────────────────────────────────────────────────────
const seedData = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/printing';
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(mongoUri);

    console.log('🗑️  Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Coupon.deleteMany({}),
      CMS.deleteMany({}),
      Order.deleteMany({}),
      DesignRequest.deleteMany({}),
    ]);

    // ─── Users ────────────────────────────────────────────────────────────────
    const salt = await bcrypt.genSalt(10);
    const [admin, staff, customer] = await Promise.all([
      User.create({
        name: 'Super Admin',
        email: 'admin@colorlex.com',
        password: await bcrypt.hash('admin123', salt),
        role: 'super_admin',
        phone: '+91 77352 49873',
      }),
      User.create({
        name: 'Priya Staff',
        email: 'staff@colorlex.com',
        password: await bcrypt.hash('staff123', salt),
        role: 'staff',
        phone: '+91 98765 00002',
      }),
      User.create({
        name: 'Rahul Sharma',
        email: 'customer@colorlex.com',
        password: await bcrypt.hash('customer123', salt),
        role: 'customer',
        phone: '+91 98765 43210',
        addresses: [
          {
            street: 'Kuruda Market Road, Near Bypass',
            city: 'Baleshwar',
            state: 'Odisha',
            zipCode: '756056',
            country: 'India',
            isDefault: true,
          },
        ],
      }),
    ]);
    console.log('✅ Users seeded:', [admin.email, staff.email, customer.email].join(', '));

    // ─── Categories ───────────────────────────────────────────────────────────
    const catDefs = [
      { name: 'Business Printing',            description: 'Visiting cards, letterheads, envelopes, ID cards and certificates.',          image: IMG.visitingCard, isFeatured: true  },
      { name: 'Marketing & Promotional',      description: 'Flyers, brochures, posters and standees for brand promotions.',               image: IMG.flyer,        isFeatured: true  },
      { name: 'Wedding & Event Printing',     description: 'Invitation cards and custom event stationery.',                               image: IMG.invitation,   isFeatured: true  },
      { name: 'Photo Printing',               description: 'Photo prints, handcrafted frames, canvas prints and editing.',                image: IMG.photoprint,   isFeatured: true  },
      { name: 'Large Format Printing',        description: 'Flex banners, vinyl decals, shop banners and wall graphics.',                 image: IMG.banner,       isFeatured: true  },
      { name: 'Signs & Display',              description: 'Acrylic plates, ACP boards, sunboards and LED glow sign boards.',             image: IMG.acrylicSign,  isFeatured: true  },
      { name: 'Stickers & Labels',            description: 'Custom waterproof vinyl, paper and clear stickers.',                          image: IMG.sticker,      isFeatured: false },
      { name: 'School & College Printing',    description: 'Student ID cards, admit cards and academic certificates.',                    image: IMG.studentId,    isFeatured: false },
      { name: 'Personalized Gifts',           description: 'Custom t-shirts, hoodies, caps, magic mugs, cushions and phone cases.',       image: IMG.tshirt,       isFeatured: true  },
      { name: 'Laser Cutting & Engraving',    description: 'Laser cut cake toppers, name cutouts and precision engraving.',               image: IMG.laserWedding, isFeatured: false },
      { name: 'Graphic Design Services',      description: 'Logos, flyers, brochures, wedding cards and social media creatives.',         image: IMG.logoDesign,   isFeatured: false },
      { name: 'Finishing & Binding Services', description: 'Lamination, spiral binding and soft/hard book binding.',                      image: IMG.binding,      isFeatured: false },
    ];

    const catDocs = await Category.insertMany(
      catDefs.map((c, index) => ({ ...c, slug: slugify(c.name), displayOrder: index + 1 }))
    );
    const C = Object.fromEntries(catDocs.map((c) => [c.name, c._id]));
    console.log('✅ Categories seeded:', catDocs.length);

    // ─── Products (clean, consistent variants & pack/unit pricing) ─────────────
    const products = [
      // 1. BUSINESS PRINTING
      {
        name: 'Standard Visiting Card',
        slug: 'standard-visiting-card',
        sku: sku('BC', 1),
        category: C['Business Printing'],
        description: 'Crisp 300 DPI business cards printed on thick 300–400 GSM art paper (pack of 100 cards).',
        images: [IMG.visitingCard, IMG.visitingCard2],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 150,
        variants: {
          sizes: [opt('100 Cards (3.5" × 2")'), opt('200 Cards (3.5" × 2")', 120), opt('100 Square (2.5" × 2.5")', 40)],
          materials: [opt('300 GSM Art Paper'), opt('350 GSM Matte Coated', 50), opt('400 GSM Thick Board', 100)],
          finishes: [opt('Matte Finish'), opt('Glossy UV', 40), opt('Soft Touch Velvet', 80)],
        },
        bulkPricing: packBulk(150),
        turnaroundOptions: stdTurnaround,
        specifications: [
          { key: 'Pack Size', value: '100 Cards' },
          { key: 'Print', value: 'CMYK 300 DPI' },
        ],
      },
      {
        name: 'Premium Visiting Card',
        slug: 'premium-visiting-card',
        sku: sku('BC', 2),
        category: C['Business Printing'],
        description: 'Luxury 450 GSM business cards with Spot UV, gold foil, or embossed highlights (pack of 100).',
        images: [IMG.visitingCard2, IMG.visitingCard],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 350,
        variants: {
          sizes: [opt('100 Cards (3.5" × 2")'), opt('100 Square (2.5" × 2.5")', 50)],
          materials: [opt('400 GSM Silk Board'), opt('450 GSM Ultra Thick', 50)],
          finishes: [opt('Spot UV Raised'), opt('Metallic Gold Foil', 100), opt('Foil + Emboss', 150)],
        },
        bulkPricing: packBulk(350),
        turnaroundOptions: stdTurnaround,
        specifications: [
          { key: 'Stock', value: '400–450 GSM Board' },
          { key: 'Finish', value: 'Spot UV / Gold Foil' },
        ],
      },
      {
        name: 'Textured Visiting Card',
        slug: 'textured-visiting-card',
        sku: sku('BC', 3),
        category: C['Business Printing'],
        description: 'Tactile linen, kraft, or cotton textured business cards for a distinctive finish (pack of 100).',
        images: [IMG.visitingCard],
        basePrice: 280,
        variants: {
          sizes: [opt('100 Cards (3.5" × 2")')],
          materials: [opt('Kraft Brown 300 GSM'), opt('Linen Texture 350 GSM', 30), opt('Cotton Rag 400 GSM', 80)],
          finishes: [opt('Single Side'), opt('Double Side', 60)],
        },
        bulkPricing: packBulk(280),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Texture', value: 'Kraft / Linen / Cotton' }],
      },
      {
        name: 'Standard Letterhead',
        slug: 'standard-letterhead',
        sku: sku('LH', 1),
        category: C['Business Printing'],
        description: 'Official A4 corporate letterheads on crisp 90–100 GSM bond paper (pack of 100 sheets).',
        images: [IMG.letterhead],
        basePrice: 450,
        variants: {
          sizes: [opt('100 Sheets (A4)'), opt('100 Sheets (A5)', 0)],
          materials: [opt('90 GSM Bond Paper'), opt('100 GSM Executive Bond', 80)],
          finishes: [opt('Single Side Print'), opt('Double Side Print', 120)],
        },
        bulkPricing: packBulk(450),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Pack Size', value: '100 Sheets' }, { key: 'Print', value: 'Full Colour CMYK' }],
      },
      {
        name: 'Premium Letterhead',
        slug: 'premium-letterhead',
        sku: sku('LH', 2),
        category: C['Business Printing'],
        description: 'Executive A4 letterheads on 120 GSM smooth paper with Spot UV or embossed branding (pack of 100).',
        images: [IMG.letterhead],
        basePrice: 750,
        variants: {
          sizes: [opt('100 Sheets (A4)')],
          materials: [opt('120 GSM Coated Paper'), opt('160 GSM Textured Paper', 150)],
          finishes: [opt('Spot UV Logo'), opt('Embossed + Spot UV', 200)],
        },
        bulkPricing: packBulk(750),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Paper', value: '120–160 GSM' }, { key: 'Finish', value: 'Spot UV / Emboss' }],
      },
      {
        name: 'Standard Envelope',
        slug: 'standard-envelope',
        sku: sku('EN', 1),
        category: C['Business Printing'],
        description: 'Self-sealing office envelopes with crisp branding in DL, C5, or C4 sizes (pack of 50).',
        images: [IMG.envelope],
        basePrice: 200,
        variants: {
          sizes: [opt('50 Envelopes (DL)'), opt('50 Envelopes (C5)', 50), opt('50 Envelopes (C4)', 100)],
          materials: [opt('90 GSM White Bond'), opt('100 GSM Ivory Paper', 40)],
          finishes: [opt('Plain White'), opt('Single Colour Logo', 80)],
        },
        bulkPricing: packBulk(200),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Pack Size', value: '50 Envelopes' }, { key: 'Seal', value: 'Self-Gummed Flap' }],
      },
      {
        name: 'Custom Printed Envelope',
        slug: 'custom-printed-envelope',
        sku: sku('EN', 2),
        category: C['Business Printing'],
        description: 'Full-colour custom printed envelopes with your logo and return address (pack of 50).',
        images: [IMG.envelope],
        basePrice: 350,
        variants: {
          sizes: [opt('50 Envelopes (DL)'), opt('50 Envelopes (C5)', 80), opt('50 Envelopes (A4)', 120)],
          materials: [opt('100 GSM White Wove'), opt('120 GSM Kraft Brown', 30)],
          finishes: [opt('Full Colour Outside'), opt('Outside + Inside Print', 100)],
        },
        bulkPricing: packBulk(350),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Print', value: 'Full Colour CMYK' }],
      },
      {
        name: 'Employee ID Card',
        slug: 'employee-id-card',
        sku: sku('ID', 1),
        category: C['Business Printing'],
        description: 'Durable 760-micron PVC employee ID cards with photo, barcode, and slot punch (per card).',
        images: [IMG.idCard],
        basePrice: 25,
        variants: {
          sizes: [opt('Standard CR80 (85.6 × 54mm)')],
          materials: [opt('White PVC 760µ'), opt('Frosted PVC', 5)],
          finishes: [opt('Glossy Laminate'), opt('Matte Laminate', 2), opt('Hologram Overlay', 8)],
        },
        bulkPricing: unitBulk(25),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Material', value: '760 Micron PVC' }, { key: 'Print', value: 'Double Sided' }],
      },
      {
        name: 'PVC ID Card',
        slug: 'pvc-id-card',
        sku: sku('ID', 2),
        category: C['Business Printing'],
        description: 'Heavy-duty PVC access, loyalty, and membership cards with QR or magnetic stripe options.',
        images: [IMG.idCard],
        basePrice: 35,
        variants: {
          sizes: [opt('Standard CR80')],
          materials: [opt('White PVC'), opt('Magnetic Stripe PVC', 15)],
          finishes: [opt('Glossy'), opt('QR / Barcode Print', 5)],
        },
        bulkPricing: unitBulk(35),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Options', value: 'QR / Barcode / Magstripe' }],
      },
      {
        name: 'Certificate Printing',
        slug: 'certificate-printing',
        sku: sku('CT', 1),
        category: C['Business Printing'],
        description: 'Award and completion certificates on 200–250 GSM art card with optional gold foil border.',
        images: [IMG.certificate],
        basePrice: 20,
        variants: {
          sizes: [opt('A4'), opt('A3', 15)],
          materials: [opt('200 GSM Art Paper'), opt('250 GSM Cardstock', 10)],
          finishes: [opt('Standard Print'), opt('Gold Foil Border', 20)],
        },
        bulkPricing: unitBulk(20),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Paper', value: '200–250 GSM Art Paper' }],
      },

      // 2. MARKETING & PROMOTIONAL
      {
        name: 'A4 Flyer Printing',
        slug: 'a4-flyer-printing',
        sku: sku('FL', 1),
        category: C['Marketing & Promotional'],
        description: 'Vibrant full-colour marketing flyers on glossy or matte art paper (pack of 100 flyers).',
        images: [IMG.flyer],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 350,
        variants: {
          sizes: [opt('100 Flyers (A5)'), opt('100 Flyers (A4)', 50), opt('100 Flyers (DL)', 20)],
          materials: [opt('130 GSM Gloss Art'), opt('170 GSM Matte Coated', 80)],
          finishes: [opt('Single Side'), opt('Double Side', 120)],
        },
        bulkPricing: packBulk(350),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Pack Size', value: '100 Flyers' }, { key: 'Print', value: '300 DPI CMYK' }],
      },
      {
        name: 'Leaflet & Promotional Leaflet',
        slug: 'leaflet-promotional',
        sku: sku('FL', 2),
        category: C['Marketing & Promotional'],
        description: 'Compact flat or folded promotional handouts for retail offers and local campaigns (pack of 100).',
        images: [IMG.flyer],
        basePrice: 280,
        variants: {
          sizes: [opt('100 Leaflets (DL Flat)'), opt('100 Leaflets (A5 Flat)', 60), opt('100 Leaflets (Tri-Fold)', 50)],
          materials: [opt('115 GSM Gloss'), opt('130 GSM Silk', 50)],
          finishes: [opt('Single Side'), opt('Double Side', 90)],
        },
        bulkPricing: packBulk(280),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Pack Size', value: '100 Leaflets' }],
      },
      {
        name: 'Bi-Fold Brochure',
        slug: 'bi-fold-brochure',
        sku: sku('BR', 1),
        category: C['Marketing & Promotional'],
        description: '4-page bi-fold brochures on silk or gloss art paper for catalogues and service menus (pack of 50).',
        images: [IMG.brochure],
        isFeatured: true,
        basePrice: 550,
        variants: {
          sizes: [opt('50 Brochures (A4 Folded to A5)'), opt('50 Brochures (A3 Folded to A4)', 200)],
          materials: [opt('150 GSM Silk Paper'), opt('170 GSM Gloss Art', 100)],
          finishes: [opt('Gloss Laminate'), opt('Matte Laminate', 50), opt('Spot UV Cover', 150)],
        },
        bulkPricing: packBulk(550),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Pages', value: '4 Pages' }, { key: 'Pack Size', value: '50 Brochures' }],
      },
      {
        name: 'Tri-Fold Brochure',
        slug: 'tri-fold-brochure',
        sku: sku('BR', 2),
        category: C['Marketing & Promotional'],
        description: 'Classic 6-panel tri-fold brochures for menus, real estate, and company profiles (pack of 50).',
        images: [IMG.brochure],
        isBestSeller: true,
        basePrice: 600,
        variants: {
          sizes: [opt('50 Brochures (A4 Tri-Fold)'), opt('50 Brochures (A3 Tri-Fold)', 220)],
          materials: [opt('150 GSM Silk'), opt('170 GSM Gloss', 100)],
          finishes: [opt('Gloss Laminate'), opt('Matte + Spot UV', 180)],
        },
        bulkPricing: packBulk(600),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Panels', value: '6 Panels' }, { key: 'Pack Size', value: '50 Brochures' }],
      },
      {
        name: 'Poster Printing',
        slug: 'poster-printing',
        sku: sku('PS', 1),
        category: C['Marketing & Promotional'],
        description: 'High-impact indoor posters in A4 to A1 sizes on semi-gloss or matte art paper.',
        images: [IMG.poster],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 50,
        variants: {
          sizes: [opt('A4'), opt('A3', 30), opt('A2', 80), opt('A1', 180)],
          materials: [opt('150 GSM Semi-Gloss'), opt('200 GSM Matte Art', 20)],
          finishes: [opt('Standard Print'), opt('Laminated', 30)],
        },
        bulkPricing: unitBulk(50),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Sizes', value: 'A4 / A3 / A2 / A1' }],
      },
      {
        name: 'Roll-Up Standee',
        slug: 'roll-up-standee',
        sku: sku('SD', 1),
        category: C['Marketing & Promotional'],
        description: 'Retractable roll-up standee banner complete with aluminium stand, carry bag, and HD print.',
        images: [IMG.standee],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 1200,
        variants: {
          sizes: [opt('2.8ft × 6.5ft Standard'), opt('3.3ft × 6.5ft Wide', 300), opt('5ft × 6.5ft XL', 700)],
          materials: [opt('Standard Stand'), opt('Heavy Duty + Padded Bag', 400)],
          finishes: [opt('Gloss Vinyl'), opt('Matte Non-Glare', 150)],
        },
        bulkPricing: unitBulk(1200),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Includes', value: 'Print + Stand + Bag' }],
      },
      {
        name: 'L-Banner Standee',
        slug: 'l-banner-standee',
        sku: sku('SD', 2),
        category: C['Marketing & Promotional'],
        description: 'Lightweight portable L-shaped display standee with vivid vinyl banner print.',
        images: [IMG.standee],
        basePrice: 700,
        variants: {
          sizes: [opt('2ft × 5.2ft'), opt('2.6ft × 6ft', 200)],
          materials: [opt('Aluminium L-Stand + Print')],
          finishes: [opt('Gloss Vinyl'), opt('Matte Vinyl', 50)],
        },
        bulkPricing: unitBulk(700),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Frame', value: 'Lightweight Aluminium' }],
      },

      // 3. WEDDING & EVENT
      {
        name: 'Wedding Invitation Card',
        slug: 'wedding-invitation-card',
        sku: sku('WE', 1),
        category: C['Wedding & Event Printing'],
        description: 'Elegant wedding invitation cards on 350–400 GSM board with matching envelope (pack of 50).',
        images: [IMG.invitation],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 600,
        variants: {
          sizes: [opt('50 Cards (5" × 7")'), opt('50 Cards (A5)', 50), opt('100 Cards (5" × 7")', 550)],
          materials: [opt('350 GSM Art Board'), opt('300 GSM Linen Texture', 150)],
          finishes: [opt('Digital Print'), opt('Gold Foil Stamp', 300), opt('Laser Cut Insert', 500)],
        },
        bulkPricing: packBulk(600),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Includes', value: 'Cards + Envelopes' }, { key: 'Pack Size', value: '50 Cards' }],
      },

      // 4. PHOTO PRINTING
      {
        name: 'Passport Photo Printing',
        slug: 'passport-photo-printing',
        sku: sku('PH', 1),
        category: C['Photo Printing'],
        description: 'Instant passport and visa photo sets compliant with official background and size standards.',
        images: [IMG.photoprint],
        basePrice: 50,
        variants: {
          sizes: [opt('Set of 8 (Passport)'), opt('Set of 6 (Visa)', 30)],
          materials: [opt('Glossy Photo Paper'), opt('Matte Photo Paper', 10)],
          finishes: [opt('Standard Print'), opt('With Background Retouch', 30)],
        },
        bulkPricing: singleItem(50),
        turnaroundOptions: [{ name: 'Same Day', extraFee: 0, estimatedDays: 'Same Day' }],
        specifications: [{ key: 'Compliance', value: 'Govt / Visa Standard' }],
      },
      {
        name: 'Photo Print (4×6 to 12×18)',
        slug: 'photo-print-4x6-to-12x18',
        sku: sku('PH', 2),
        category: C['Photo Printing'],
        description: 'Lab-quality photo prints on archival Fuji Crystal paper from 4×6 to 12×18 display prints.',
        images: [IMG.photoprint],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 20,
        variants: {
          sizes: [opt('4" × 6"'), opt('5" × 7"', 10), opt('8" × 10"', 30), opt('12" × 18"', 100)],
          materials: [opt('Glossy Photo Paper'), opt('Matte Photo Paper', 5)],
          finishes: [opt('Standard Print'), opt('Colour Enhancement', 25)],
        },
        bulkPricing: unitBulk(20),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Paper', value: 'Archival Photo Paper' }],
      },
      {
        name: 'Canvas Photo Print',
        slug: 'canvas-photo-print',
        sku: sku('PH', 3),
        category: C['Photo Printing'],
        description: 'Gallery-wrapped pigment canvas prints stretched on solid wood frame with UV protection.',
        images: [IMG.canvas],
        isFeatured: true,
        basePrice: 600,
        variants: {
          sizes: [opt('12" × 16"'), opt('16" × 20"', 300), opt('20" × 24"', 600)],
          materials: [opt('Satin Canvas 280 GSM'), opt('Fine Art Canvas 320 GSM', 200)],
          finishes: [opt('Gallery Wrap'), opt('Gallery Wrap + UV Coat', 150)],
        },
        bulkPricing: unitBulk(600),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Frame', value: 'Solid Wood Stretcher' }],
      },
      {
        name: 'Premium Handcrafted Photo Frames',
        slug: 'photo-frame-printing',
        sku: sku('PH', 4),
        category: C['Photo Printing'],
        description: 'Handcrafted solid eco-wood photo frames with crystal-clear shatterproof glass and 300 DPI luster prints.',
        images: [
          '/images/banner-6.png',
          'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=800&q=80',
        ],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 299,
        variants: {
          sizes: [
            opt('4" × 6"'),
            opt('5" × 7"', 100),
            opt('6" × 8"', 180),
            opt('8" × 10"', 300),
            opt('10" × 12"', 450),
            opt('12" × 16"', 700),
          ],
          materials: [
            { name: 'Black Wood', priceModifier: 0, colorCode: '#1e293b' },
            { name: 'Natural Teak', priceModifier: 50, colorCode: '#b45309' },
            { name: 'Gallery White', priceModifier: 30, colorCode: '#f8fafc' },
            { name: 'Royal Walnut', priceModifier: 80, colorCode: '#451a03' },
            { name: 'Floating Acrylic', priceModifier: 150, colorCode: '#38bdf8' },
          ],
          finishes: [
            opt('Glossy + Crystal Glass'),
            opt('Matte + Anti-Glare Glass', 60),
            opt('Textured Canvas Print', 120),
          ],
        },
        bulkPricing: unitBulk(299),
        turnaroundOptions: stdTurnaround,
        specifications: [
          { key: 'Frame', value: '1-Inch Solid Eco-Wood' },
          { key: 'Glass', value: 'Shatterproof Acrylic' },
          { key: 'Print', value: '300 DPI Archival Luster' },
        ],
        rating: 4.9,
        reviewCount: 128,
        reviews: [
          {
            author: 'Aarav Mehta',
            rating: 5,
            date: '2 days ago',
            verified: true,
            sizePurchased: '12" × 16"',
            comment: 'The teak wood texture is rich and the 300 DPI print clarity brought our wedding photo to life.',
          },
          {
            author: 'Sneha Patel',
            rating: 5,
            date: '1 week ago',
            verified: true,
            sizePurchased: '8" × 10"',
            comment: 'The ColorLex design team sent a digital proof within 2 hours. Super clean packaging.',
          },
        ],
      },
      {
        name: 'Photo Editing Services',
        slug: 'photo-editing-services',
        sku: sku('PE', 1),
        category: C['Photo Printing'],
        description: 'Background removal, old photo restoration, colour correction and retouching by studio artists.',
        images: [IMG.photoprint],
        basePrice: 100,
        variants: {
          sizes: [opt('Basic Retouch (1 Photo)'), opt('Advanced Edit', 150), opt('Old Photo Restoration', 300)],
          materials: [opt('Digital File Only'), opt('Digital + 8×10 Print', 120)],
          finishes: [opt('High-Res JPG'), opt('JPG + Editable PSD', 50)],
        },
        bulkPricing: singleItem(100),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Delivery', value: 'Digital / Print' }],
      },

      // 5. LARGE FORMAT PRINTING
      {
        name: 'Frontlit Flex Printing',
        slug: 'frontlit-flex-printing',
        sku: sku('LF', 1),
        category: C['Large Format Printing'],
        description: 'Weatherproof outdoor flex banners printed with UV-resistant eco-solvent inks.',
        images: [IMG.flex],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 180,
        variants: {
          sizes: [opt('3ft × 2ft'), opt('4ft × 2ft', 60), opt('6ft × 3ft', 220), opt('8ft × 4ft', 480)],
          materials: [opt('440 GSM Standard Flex'), opt('Star Flex Premium', 80), opt('Backlit Flex', 120)],
          finishes: [opt('Plain Edge'), opt('With Metal Eyelets', 40)],
        },
        bulkPricing: unitBulk(180),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Material', value: '440 GSM Star / Frontlit Flex' }],
      },
      {
        name: 'Vinyl Sticker / Decal Printing',
        slug: 'vinyl-sticker-decal-printing',
        sku: sku('LF', 2),
        category: C['Large Format Printing'],
        description: 'Self-adhesive vinyl decals for shop windows, signage boards, walls and vehicles.',
        images: [IMG.vinyl],
        isFeatured: true,
        basePrice: 150,
        variants: {
          sizes: [opt('2ft × 1.5ft'), opt('3ft × 2ft', 120), opt('4ft × 3ft', 300)],
          materials: [opt('Glossy Vinyl'), opt('Matte Vinyl', 20), opt('Clear Transparent', 40), opt('Reflective 3M', 150)],
          finishes: [opt('Standard Cut'), opt('Custom Die Cut', 60)],
        },
        bulkPricing: unitBulk(150),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Durability', value: 'Waterproof Indoor/Outdoor' }],
      },
      {
        name: 'Event & Shop Banner',
        slug: 'event-shop-banner',
        sku: sku('LF', 3),
        category: C['Large Format Printing'],
        description: 'Heavy-duty PVC event and shop banners with welded edges and metal hanging eyelets.',
        images: [IMG.banner],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 240,
        variants: {
          sizes: [opt('2ft × 4ft'), opt('3ft × 6ft', 160), opt('4ft × 8ft', 360), opt('5ft × 10ft', 600)],
          materials: [opt('270 GSM Vinyl'), opt('440 GSM Heavy Duty', 80)],
          finishes: [opt('With Eyelets'), opt('With Pole Pockets', 50)],
        },
        bulkPricing: unitBulk(240),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Weatherproof', value: '3+ Years Outdoor' }],
      },
      {
        name: 'Wall Graphics & Wall Stickers',
        slug: 'wall-graphics-wall-stickers',
        sku: sku('LF', 4),
        category: C['Large Format Printing'],
        description: 'Custom indoor wall murals, glass frosting, and one-way vision window films.',
        images: [IMG.wallGraphics],
        basePrice: 220,
        variants: {
          sizes: [opt('2ft × 2ft'), opt('4ft × 3ft', 280), opt('6ft × 4ft', 650)],
          materials: [opt('Removable Wall Vinyl'), opt('Permanent Wall Vinyl', 40), opt('One-Way Vision Film', 120)],
          finishes: [opt('Matte Finish'), opt('Gloss Finish', 0)],
        },
        bulkPricing: unitBulk(220),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Surface', value: 'Painted Wall / Glass' }],
      },
      {
        name: 'Vehicle & Hoarding Graphics',
        slug: 'vehicle-hoarding-graphics',
        sku: sku('LF', 5),
        category: C['Large Format Printing'],
        description: 'Cast vinyl vehicle wraps and large outdoor hoarding graphics with 5-year UV rating.',
        images: [IMG.vinyl],
        basePrice: 400,
        variants: {
          sizes: [opt('Door Decal Set (2ft × 1ft)'), opt('Half Wrap Panel', 800), opt('Hoarding Panel (8ft × 4ft)', 1200)],
          materials: [opt('Cast Vinyl 120µ'), opt('3M Cast Vinyl', 300)],
          finishes: [opt('Gloss Laminate'), opt('Matte Laminate', 100)],
        },
        bulkPricing: singleItem(400),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Durability', value: '5+ Years UV Rated' }],
      },

      // 6. SIGNS & DISPLAY
      {
        name: 'Acrylic Sign Board & Name Plate',
        slug: 'acrylic-sign-board-name-plate',
        sku: sku('SG', 1),
        category: C['Signs & Display'],
        description: 'Clear or frosted acrylic name plates and office boards with stainless steel mounting studs.',
        images: [IMG.acrylicSign],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 500,
        variants: {
          sizes: [opt('6" × 4" Plate'), opt('12" × 8" Door Sign', 200), opt('24" × 12" Shop Board', 750)],
          materials: [opt('5mm Clear Acrylic'), opt('5mm Frosted Acrylic', 100), opt('8mm Heavy Acrylic', 200)],
          finishes: [opt('UV Direct Print'), opt('Laser Engraved + UV', 180)],
        },
        bulkPricing: unitBulk(500),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Mounting', value: 'Steel Studs Included' }],
      },
      {
        name: 'Acrylic QR Code & Logo Board',
        slug: 'acrylic-qr-code-logo-board',
        sku: sku('SG', 2),
        category: C['Signs & Display'],
        description: 'Countertop acrylic UPI QR payment stands and custom brand logo boards.',
        images: [IMG.acrylicSign],
        basePrice: 350,
        variants: {
          sizes: [opt('A5 Counter Stand'), opt('A4 Stand', 150), opt('A3 Wall Board', 300)],
          materials: [opt('5mm Clear Acrylic'), opt('Gold Mirror Acrylic', 120)],
          finishes: [opt('UV Print'), opt('Laser Engraved', 100)],
        },
        bulkPricing: unitBulk(350),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Use', value: 'UPI QR / Counter Display' }],
      },
      {
        name: 'ACP Sign Board & Shop Board',
        slug: 'acp-sign-board-shop-board',
        sku: sku('SG', 3),
        category: C['Signs & Display'],
        description: 'Weatherproof Aluminium Composite Panel (ACP) boards for shop fronts and directional signs.',
        images: [IMG.signboard],
        isFeatured: true,
        basePrice: 650,
        variants: {
          sizes: [opt('2ft × 1ft'), opt('3ft × 2ft', 550), opt('4ft × 2ft', 900)],
          materials: [opt('3mm ACP Panel'), opt('4mm Alucobond ACP', 250)],
          finishes: [opt('Vinyl Lettering'), opt('UV Direct Print', 200)],
        },
        bulkPricing: unitBulk(650),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Panel', value: '3mm / 4mm ACP' }],
      },
      {
        name: 'PVC Foam Board & Sunboard',
        slug: 'pvc-foam-board-sunboard',
        sku: sku('SG', 4),
        category: C['Signs & Display'],
        description: 'Lightweight sunboard displays for indoor notices, photo mounts and exhibition stands.',
        images: [IMG.pvcSign],
        basePrice: 150,
        variants: {
          sizes: [opt('A4 Board'), opt('A3 Board', 80), opt('A2 Board', 180)],
          materials: [opt('5mm PVC Sunboard'), opt('10mm Thick PVC', 80)],
          finishes: [opt('Matte Vinyl'), opt('Gloss Vinyl', 20)],
        },
        bulkPricing: unitBulk(150),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Material', value: '5mm / 10mm PVC Foam' }],
      },
      {
        name: 'LED Glow Sign Board',
        slug: 'led-glow-sign-board',
        sku: sku('SG', 5),
        category: C['Signs & Display'],
        description: 'High-brightness LED backlit acrylic glow sign boards built for shops, cafes and clinics.',
        images: [IMG.ledSign],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 1499,
        variants: {
          sizes: [opt('2ft × 1ft'), opt('3ft × 1.5ft', 900), opt('4ft × 2ft', 1700), opt('6ft × 2ft', 2800)],
          materials: [opt('LED + Acrylic Face'), opt('LED + Aluminium Frame', 400)],
          finishes: [opt('Single Side'), opt('Double Side', 600)],
        },
        bulkPricing: singleItem(1499),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Lighting', value: 'Waterproof LED Modules' }, { key: 'Power', value: '12V Adapter Included' }],
      },

      // 7. STICKERS & LABELS
      {
        name: 'Custom Vinyl & Paper Stickers',
        slug: 'custom-vinyl-paper-stickers',
        sku: sku('ST', 1),
        category: C['Stickers & Labels'],
        description: 'Custom shaped waterproof vinyl and paper labels for bottles, boxes and jars (pack of 50).',
        images: [IMG.sticker],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 250,
        variants: {
          sizes: [opt('50 Stickers (2" × 2")'), opt('50 Stickers (3" × 3")', 100), opt('100 Stickers (2" × 2")', 180)],
          materials: [opt('Paper Sticker'), opt('Waterproof Gloss Vinyl', 80), opt('Matte Vinyl', 80), opt('Transparent Clear', 100)],
          finishes: [opt('Kiss Cut Sheet'), opt('Individual Die Cut', 80)],
        },
        bulkPricing: packBulk(250),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Pack Size', value: '50 / 100 Stickers' }],
      },

      // 8. SCHOOL & COLLEGE
      {
        name: 'Student ID Card',
        slug: 'student-id-card',
        sku: sku('SC', 1),
        category: C['School & College Printing'],
        description: 'School and college PVC ID cards with student photo, class details, and barcode/QR.',
        images: [IMG.studentId],
        basePrice: 20,
        variants: {
          sizes: [opt('CR80 Standard')],
          materials: [opt('760 Micron White PVC')],
          finishes: [opt('Single Side'), opt('Double Side + QR', 8)],
        },
        bulkPricing: unitBulk(20),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Material', value: '760µ PVC' }],
      },
      {
        name: 'Admit Card & Mark Sheet Printing',
        slug: 'admit-card-mark-sheet-printing',
        sku: sku('SC', 2),
        category: C['School & College Printing'],
        description: 'Custom institution-branded exam admit cards and mark sheets on 150 GSM paper (pack of 100).',
        images: [IMG.certificate],
        basePrice: 400,
        variants: {
          sizes: [opt('100 Sheets (A5)'), opt('100 Sheets (A4)', 150)],
          materials: [opt('120 GSM Bond'), opt('150 GSM Art Paper', 80)],
          finishes: [opt('Single Side'), opt('Double Side', 120)],
        },
        bulkPricing: packBulk(400),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Pack Size', value: '100 Sheets' }],
      },
      {
        name: 'Student Certificate Printing',
        slug: 'student-certificate-printing',
        sku: sku('SC', 3),
        category: C['School & College Printing'],
        description: 'Academic and sports achievement certificates on 250 GSM textured card.',
        images: [IMG.certificate],
        basePrice: 25,
        variants: {
          sizes: [opt('A4'), opt('A3', 20)],
          materials: [opt('200 GSM Matte Art'), opt('250 GSM Board', 15)],
          finishes: [opt('Standard Print'), opt('Gold Foil Border', 20)],
        },
        bulkPricing: unitBulk(25),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Paper', value: '200–250 GSM Board' }],
      },

      // 9. PERSONALIZED GIFTS
      {
        name: 'Custom Printed T-Shirt',
        slug: 'custom-printed-t-shirt',
        sku: sku('GF', 1),
        category: C['Personalized Gifts'],
        description: '100% cotton custom printed t-shirts with vibrant, wash-safe prints for events and gifts.',
        images: [IMG.tshirt],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 350,
        variants: {
          sizes: [opt('S'), opt('M'), opt('L'), opt('XL', 20), opt('2XL', 40)],
          materials: [opt('180 GSM Round Neck'), opt('220 GSM Heavy Cotton', 80), opt('Polo Collar', 100)],
          finishes: [opt('Front Print'), opt('Front + Back Print', 100)],
        },
        bulkPricing: unitBulk(350),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Fabric', value: '100% Combed Cotton' }],
      },
      {
        name: 'Custom Hoodie & Sweatshirt',
        slug: 'custom-hoodie-sweatshirt',
        sku: sku('GF', 2),
        category: C['Personalized Gifts'],
        description: 'Warm 320 GSM fleece custom hoodies for college fests, clubs, and winter merch.',
        images: [IMG.hoodie],
        basePrice: 650,
        variants: {
          sizes: [opt('S'), opt('M'), opt('L'), opt('XL', 30), opt('2XL', 60)],
          materials: [opt('320 GSM Pullover'), opt('Zip Hoodie', 150)],
          finishes: [opt('Front Print'), opt('Front + Back Print', 120)],
        },
        bulkPricing: unitBulk(650),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Fabric', value: '320 GSM Cotton Fleece' }],
      },
      {
        name: 'Custom Printed Cap',
        slug: 'custom-printed-cap',
        sku: sku('GF', 3),
        category: C['Personalized Gifts'],
        description: 'Adjustable cotton or sports caps with custom embroidered or printed logos.',
        images: [IMG.tshirt],
        basePrice: 200,
        variants: {
          sizes: [opt('Free Size Adjustable')],
          materials: [opt('Cotton Twill'), opt('Sports Polyester', 40)],
          finishes: [opt('Front Logo Print'), opt('3D Embroidery', 80)],
        },
        bulkPricing: unitBulk(200),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Fit', value: 'Adjustable Strap' }],
      },
      {
        name: 'Personalized Magic Mug',
        slug: 'personalized-magic-mug',
        sku: sku('GF', 4),
        category: C['Personalized Gifts'],
        description: 'Heat-reactive magic ceramic mugs and classic white photo mugs with full-wrap sublimation.',
        images: [IMG.mug],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 249,
        variants: {
          sizes: [opt('11oz Standard'), opt('15oz Large', 80)],
          materials: [opt('White Ceramic Mug'), opt('Magic Colour-Change', 50), opt('Steel Travel Mug', 150)],
          finishes: [opt('Full Wrap Print'), opt('With Gift Box', 50)],
        },
        bulkPricing: unitBulk(249),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Capacity', value: '11oz / 15oz' }, { key: 'Print', value: 'HD Sublimation' }],
      },
      {
        name: 'Personalized Photo Cushion & Frame',
        slug: 'personalized-photo-cushion-frame',
        sku: sku('GF', 5),
        category: C['Personalized Gifts'],
        description: 'Soft satin or velvet custom photo cushions with plush filler — ideal personalized gift.',
        images: [IMG.cushion],
        basePrice: 350,
        variants: {
          sizes: [opt('12" × 12" Cushion'), opt('16" × 16" Cushion', 120)],
          materials: [opt('Satin Cushion'), opt('Velvet Cushion', 80)],
          finishes: [opt('Cover + Soft Filler'), opt('With Gift Wrap', 50)],
        },
        bulkPricing: unitBulk(350),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Includes', value: 'Printed Cover + Filler' }],
      },
      {
        name: 'Custom Mobile Cover',
        slug: 'custom-mobile-cover',
        sku: sku('GF', 6),
        category: C['Personalized Gifts'],
        description: 'Custom photo phone cases for iPhone, Samsung, OnePlus, Vivo, and Oppo models.',
        images: [IMG.mobilecover],
        isBestSeller: true,
        basePrice: 199,
        variants: {
          sizes: [opt('iPhone'), opt('Samsung Galaxy'), opt('OnePlus / Vivo / Oppo')],
          materials: [opt('Soft Silicone TPU'), opt('Hard Matte Shell', 0), opt('Glass Back Case', 100)],
          finishes: [opt('Sublimation Print'), opt('UV Raised Print', 30)],
        },
        bulkPricing: unitBulk(199),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Note', value: 'Mention phone model in note' }],
      },
      {
        name: 'Personalized Mouse Pad & Keychain',
        slug: 'personalized-mouse-pad-keychain',
        sku: sku('GF', 7),
        category: C['Personalized Gifts'],
        description: 'Custom printed anti-slip photo mouse pads and acrylic/metal gift keychains.',
        images: [IMG.keychain],
        basePrice: 149,
        variants: {
          sizes: [opt('Mouse Pad (22 × 18cm)'), opt('Large Pad (24 × 20cm)', 40), opt('Mouse Pad + Keychain Combo', 70)],
          materials: [opt('Neoprene Rubber Base'), opt('Extended Smooth Weave', 30)],
          finishes: [opt('Standard Print'), opt('Gift Box Packed', 40)],
        },
        bulkPricing: unitBulk(149),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Base', value: 'Anti-Slip Rubber' }],
      },

      // 10. LASER CUTTING & ENGRAVING
      {
        name: 'Wedding Laser Cut Décor',
        slug: 'wedding-laser-cut-decor',
        sku: sku('LC', 1),
        category: C['Laser Cutting & Engraving'],
        description: 'Precision laser cut cake toppers, couple name cutouts and event signs in wood or mirror acrylic.',
        images: [IMG.laserWedding],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 199,
        variants: {
          sizes: [opt('Cake Topper'), opt('Name Cutout (30cm)', 100), opt('Event Sign (A4)', 200)],
          materials: [opt('3mm MDF Wood'), opt('Clear Acrylic', 50), opt('Gold Mirror Acrylic', 100)],
          finishes: [opt('Natural / Clear'), opt('Gold Painted', 80), opt('Rose Gold Painted', 80)],
        },
        bulkPricing: unitBulk(199),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Precision', value: '±0.1mm Laser Cut' }],
      },
      {
        name: 'Custom Name Cutout',
        slug: 'custom-name-cutout',
        sku: sku('LC', 2),
        category: C['Laser Cutting & Engraving'],
        description: 'Custom wall name cutouts in MDF or acrylic for bedrooms, studios and birthday backdrops.',
        images: [IMG.laserWedding],
        basePrice: 150,
        variants: {
          sizes: [opt('12" Wide'), opt('18" Wide', 100), opt('24" Wide', 200)],
          materials: [opt('5mm MDF'), opt('3mm Black Acrylic', 80), opt('Gold Mirror Acrylic', 120)],
          finishes: [opt('Natural Finish'), opt('Single Colour Paint', 50)],
        },
        bulkPricing: singleItem(150),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Fonts', value: 'Any Custom Font' }],
      },
      {
        name: 'Laser Engraving Service',
        slug: 'laser-engraving-service',
        sku: sku('LC', 3),
        category: C['Laser Cutting & Engraving'],
        description: 'Permanent laser engraving of names, logos, photos or QR codes on wood, acrylic and metal.',
        images: [IMG.laserEngraving],
        basePrice: 100,
        variants: {
          sizes: [opt('Name Engraving'), opt('QR Code Engraving', 80), opt('Logo Engraving', 100), opt('Photo Engraving', 250)],
          materials: [opt('Wood / Acrylic'), opt('Anodized Metal', 50)],
          finishes: [opt('Standard Engrave'), opt('Deep Engrave', 80)],
        },
        bulkPricing: unitBulk(100),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Surfaces', value: 'Wood, Acrylic, Metal, Leather' }],
      },

      // 11. GRAPHIC DESIGN SERVICES
      {
        name: 'Logo & Brand Identity Design',
        slug: 'logo-brand-identity-design',
        sku: sku('DS', 1),
        category: C['Graphic Design Services'],
        description: 'Custom business logo design with vector source files and optional visiting card + letterhead kit.',
        images: [IMG.logoDesign],
        isFeatured: true,
        isBestSeller: true,
        basePrice: 1499,
        variants: {
          sizes: [opt('Logo Only (3 Concepts)'), opt('Logo + Business Kit', 1500)],
          materials: [opt('All Formats (PDF, PNG, SVG, AI)')],
          finishes: [opt('3 Revisions'), opt('Unlimited Revisions', 1000)],
        },
        bulkPricing: singleItem(1499),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Files', value: 'Vector AI / SVG / PDF / PNG' }],
      },
      {
        name: 'Flyer & Poster Design',
        slug: 'flyer-poster-design',
        sku: sku('DS', 2),
        category: C['Graphic Design Services'],
        description: 'Creative print-ready layout design for promotional flyers, shop posters and restaurant menus.',
        images: [IMG.designServices],
        isBestSeller: true,
        basePrice: 499,
        variants: {
          sizes: [opt('Flyer (A5/A4)'), opt('Poster (A3/A2)', 200), opt('Menu Card Design', 400)],
          materials: [opt('Print-Ready PDF + JPG')],
          finishes: [opt('2 Revisions'), opt('5 Revisions', 250)],
        },
        bulkPricing: singleItem(499),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Output', value: '300 DPI Print-Ready PDF' }],
      },
      {
        name: 'Brochure & Catalogue Design',
        slug: 'brochure-catalogue-design',
        sku: sku('DS', 3),
        category: C['Graphic Design Services'],
        description: 'Multi-panel bi-fold, tri-fold and product catalogue layouts ready for print and digital sharing.',
        images: [IMG.designServices],
        basePrice: 1200,
        variants: {
          sizes: [opt('Bi-Fold (4 Pages)'), opt('Tri-Fold (6 Panels)', 400), opt('12-Page Catalogue', 1800)],
          materials: [opt('Print-Ready + Digital PDF')],
          finishes: [opt('2 Revisions'), opt('5 Revisions', 400)],
        },
        bulkPricing: singleItem(1200),
        turnaroundOptions: largeTurnaround,
        specifications: [{ key: 'Delivery', value: 'Print & Web PDF' }],
      },
      {
        name: 'Wedding Card & Invitation Design',
        slug: 'wedding-card-invitation-design',
        sku: sku('DS', 4),
        category: C['Graphic Design Services'],
        description: 'Bespoke digital or print-ready wedding and birthday invitation designs with custom motifs.',
        images: [IMG.invitation],
        isBestSeller: true,
        basePrice: 599,
        variants: {
          sizes: [opt('Single Page E-Invite'), opt('Card + Envelope Layout', 400)],
          materials: [opt('WhatsApp Video / PDF + Print File')],
          finishes: [opt('3 Revisions'), opt('Unlimited Revisions', 400)],
        },
        bulkPricing: singleItem(599),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Concepts', value: '2–3 Theme Previews' }],
      },
      {
        name: 'Social Media & Digital Design',
        slug: 'social-media-digital-design',
        sku: sku('DS', 5),
        category: C['Graphic Design Services'],
        description: 'Scroll-stopping Instagram posts, festival creatives, banners and YouTube thumbnails.',
        images: [IMG.logoDesign],
        basePrice: 299,
        variants: {
          sizes: [opt('Single Post'), opt('5-Post Pack', 900), opt('10-Post Pack', 1600)],
          materials: [opt('HD PNG / JPG')],
          finishes: [opt('2 Revisions')],
        },
        bulkPricing: singleItem(299),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Platforms', value: 'Instagram / Facebook / YouTube' }],
      },

      // 12. FINISHING & BINDING
      {
        name: 'Glossy & Matte Lamination',
        slug: 'glossy-matte-lamination',
        sku: sku('FB', 1),
        category: C['Finishing & Binding Services'],
        description: 'Hot thermal lamination in glossy, matte or velvet finish for sheets up to A1 size (pack of 10).',
        images: [IMG.lamination],
        basePrice: 50,
        variants: {
          sizes: [opt('10 Sheets (A4)'), opt('10 Sheets (A3)', 60), opt('10 Sheets (A2)', 150)],
          materials: [opt('Glossy Film'), opt('Matte Film', 20), opt('Velvet Soft Touch', 50)],
          finishes: [opt('Single Side'), opt('Double Side', 30)],
        },
        bulkPricing: packBulk(50),
        turnaroundOptions: [{ name: 'Same Day', extraFee: 0, estimatedDays: 'Same Day' }],
        specifications: [{ key: 'Pack Size', value: '10 Sheets' }],
      },
      {
        name: 'Spiral Binding',
        slug: 'spiral-binding',
        sku: sku('FB', 2),
        category: C['Finishing & Binding Services'],
        description: 'Neat spiral or wire-o binding with clear front cover for notes, manuals and reports.',
        images: [IMG.binding],
        basePrice: 50,
        variants: {
          sizes: [opt('Up to 50 Pages'), opt('51–100 Pages', 30), opt('101–200 Pages', 60)],
          materials: [opt('Plastic Spiral'), opt('Metal Wire-O', 30)],
          finishes: [opt('Clear Front Cover'), opt('Printed Cover', 70)],
        },
        bulkPricing: unitBulk(50),
        turnaroundOptions: [{ name: 'Same Day', extraFee: 0, estimatedDays: 'Same Day' }],
        specifications: [{ key: 'Cover', value: 'Clear PVC / Printed' }],
      },
      {
        name: 'Soft & Hard Binding',
        slug: 'soft-hard-binding',
        sku: sku('FB', 3),
        category: C['Finishing & Binding Services'],
        description: 'Perfect soft binding and gold-embossed hard cover binding for thesis and project reports.',
        images: [IMG.binding],
        basePrice: 120,
        variants: {
          sizes: [opt('Soft Bind (Up to 100p)'), opt('Soft Bind (101–200p)', 60), opt('Hard Cover Bind', 180)],
          materials: [opt('Matte Cover'), opt('Rexine Hardcover', 100)],
          finishes: [opt('Plain Cover'), opt('Gold Foil Title', 80)],
        },
        bulkPricing: unitBulk(120),
        turnaroundOptions: stdTurnaround,
        specifications: [{ key: 'Use', value: 'Thesis / Reports / Books' }],
      },
    ];

    const productDocs = await Product.insertMany(products);
    console.log('✅ Products seeded:', productDocs.length);

    // ─── Coupons (aligned with site banners & checkout placeholders) ──────────
    await Coupon.insertMany([
      {
        code: 'COLORLEX15',
        discountType: 'percentage',
        discountValue: 15,
        minOrderAmount: 500,
        maxDiscount: 500,
        validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        usageLimit: 1000,
        isActive: true,
      },
      {
        code: 'WELCOME10',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 0,
        maxDiscount: 300,
        validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        usageLimit: 1000,
        isActive: true,
      },
      {
        code: 'NEWORDER',
        discountType: 'fixed',
        discountValue: 150,
        minOrderAmount: 800,
        maxDiscount: 150,
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        usageLimit: 500,
        isActive: true,
      },
    ]);
    console.log('✅ Coupons seeded: COLORLEX15, WELCOME10, NEWORDER');

    // ─── CMS ──────────────────────────────────────────────────────────────────
    await CMS.create({
      banners: [
        {
          title: 'Premium Business Cards from ₹150',
          subtitle: '300–450 GSM with Spot UV, Gold Foil & Soft Touch finishes',
          image: IMG.visitingCard,
          link: '/catalog?category=business-printing',
          buttonText: 'Order Visiting Cards',
        },
        {
          title: 'Shop Boards & Flex Printing',
          subtitle: 'LED signs, ACP boards, and outdoor flex banners',
          image: IMG.ledSign,
          link: '/catalog?category=large-format-printing',
          buttonText: 'Browse Signage',
        },
        {
          title: 'Wedding Invitations & Décor',
          subtitle: 'Laser cut cake toppers and foil-stamped invitation cards',
          image: IMG.invitation,
          link: '/catalog?category=wedding-event-printing',
          buttonText: 'Explore Collections',
        },
      ],
      testimonials: [
        {
          name: 'Arjun Mehta',
          company: 'Mehta & Co. Jewellers',
          rating: 5,
          comment: 'The acrylic shop board and visiting cards exceeded our expectations. Fast delivery and crisp quality!',
        },
        {
          name: 'Priya Nair',
          company: 'Wedding Planner',
          rating: 5,
          comment: 'Ordered laser cut wedding décor and invitation cards. Professional team and delivered on time.',
        },
        {
          name: 'Ravi Kumar',
          company: 'Tech Startup',
          rating: 5,
          comment: 'Got our logo designed and company brochures printed at very fair prices.',
        },
      ],
      faqs: [
        {
          question: 'What file format do you accept for printing?',
          answer: 'We accept PDF, AI, EPS, PSD, high-resolution PNG and JPG (300 DPI recommended).',
        },
        {
          question: 'Do you provide custom design help?',
          answer: 'Yes! Pick "We Design It" on any product or submit a Custom Design Request and we send a free digital proof before printing.',
        },
        {
          question: 'How long does delivery take?',
          answer: 'Standard orders take 2–3 business days. Same-day or 24-hour express options are available on most items.',
        },
      ],
      announcementBar: {
        text: '🎉 Bulk Printing Special — Get 15% OFF with code COLORLEX15 | Free Digital Proof Before Print!',
        isActive: true,
        link: '/catalog',
      },
    });
    console.log('✅ CMS seeded');

    // ─── Sample Order (clean realistic checkout values) ───────────────────────
    const frameProd = productDocs.find((p) => p.slug === 'photo-frame-printing');
    if (frameProd) {
      const subtotal = 598; // 2 × ₹299
      const taxAmount = Number((subtotal * 0.18).toFixed(2));
      const shippingAmount = 150;
      const finalAmount = Number((subtotal + taxAmount + shippingAmount).toFixed(2));

      await Order.create({
        orderNumber: 'CLX-001001',
        customer: customer._id,
        items: [
          {
            product: frameProd._id,
            title: frameProd.name,
            variantSelections: {
              size: '4" × 6"',
              material: 'Black Wood',
              finish: 'Glossy + Crystal Glass',
              turnaround: 'Standard (2-3 Days)',
            },
            quantity: 2,
            unitPrice: 299,
            calculatedPrice: subtotal,
          },
        ],
        totalAmount: subtotal,
        discountAmount: 0,
        taxAmount,
        shippingAmount,
        finalAmount,
        couponCode: '',
        shippingAddress: customer.addresses[0],
        paymentMethod: 'upi',
        paymentStatus: 'paid',
        orderStatus: 'Printing',
      });
    }
    console.log('✅ Sample order seeded');

    console.log('\n🎉 Clean database seed completed!');
    console.log(`   📦 ${catDocs.length} categories`);
    console.log(`   🛍️  ${productDocs.length} products`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedData();
