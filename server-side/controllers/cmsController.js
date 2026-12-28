import CMS from '../models/CMS.js';
import { optimizeCloudinaryUrl, optimizeCmsMedia } from '../utils/cloudinaryUrl.js';

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'e5gwgkw9';
const defaultBannerUrl = (src) =>
  `https://res.cloudinary.com/${CLOUD_NAME}/image/fetch/f_auto,q_auto,c_limit,w_1200/${encodeURIComponent(src)}`;

export const getCMSContent = async (req, res) => {
  try {
    let cms = await CMS.findOne();
    if (!cms) {
      cms = await CMS.create({
        banners: [
          {
            title: 'High-Impact Custom Business Cards',
            subtitle: 'Elevate your brand image with ultra-thick matte & spot UV finishes',
            image: defaultBannerUrl('https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=max&w=1200&q=80'),
            link: '/catalog',
            buttonText: 'Order Cards Now'
          },
          {
            title: 'Vibrant Outdoor Vinyl Banners & Signage',
            subtitle: 'Weather-resistant heavy duty vinyl starting at competitive rates',
            image: defaultBannerUrl('https://images.unsplash.com/photo-1562654501-a0ccc0fc3fb1?auto=format&fit=max&w=1200&q=80'),
            link: '/catalog',
            buttonText: 'Explore Signage'
          }
        ],
        testimonials: [
          {
            name: 'Sarah Jenkins',
            company: 'Creative Studio CEO',
            rating: 5,
            comment: 'ColorLex produced our annual conference flyers and vinyl banners with incredible color accuracy!'
          },
          {
            name: 'Rajesh Sharma',
            company: 'Tech Pulse Marketing Lead',
            rating: 5,
            comment: 'Fast turnaround, great design proof approval process, and premium paper quality. 10/10 service.'
          }
        ],
        faqs: [
          {
            question: 'What design file formats do you accept for print?',
            answer: 'We accept vector PDF, AI (Adobe Illustrator), EPS, PSD, high-resolution PNG, and TIFF (300 DPI min).'
          },
          {
            question: 'How does the Design Proof Approval workflow work?',
            answer: 'Once you place your order or submit a request, our team uploads a digital proof to your dashboard for approval before printing starts.'
          }
        ]
      });
    }
    return res.json({ success: true, data: optimizeCmsMedia(cms.toObject()) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateCMSContent = async (req, res) => {
  try {
    const payload = { ...req.body };
    if (Array.isArray(payload.banners)) {
      payload.banners = payload.banners.map((b) =>
        b && b.image
          ? { ...b, image: optimizeCloudinaryUrl(b.image, { maxWidth: 1600 }) }
          : b
      );
    }

    let cms = await CMS.findOne();
    if (!cms) {
      cms = new CMS(payload);
    } else {
      Object.assign(cms, payload);
    }
    await cms.save();
    return res.json({
      success: true,
      message: 'CMS Content updated successfully',
      data: optimizeCmsMedia(cms.toObject())
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
