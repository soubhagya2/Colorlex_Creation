import React from 'react';
import { motion } from 'framer-motion';
import photoFrame from '../../assets/images/photoFrame.png';
import { handleImageError } from '../../utils/imageOptimizer';

/**
 * PhotoWallCollage
 * Displays the photo frame showcase image with a clean dark ambient backdrop.
 */
export default function PhotoWallCollage({ className = '' }) {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`w-full select-none ${className}`}
    >
      <img
        src={photoFrame}
        alt="Premium Photo Frame Collection - Wall Collage Showcase"
        width={1536}
        height={1024}
        className="w-full h-auto rounded-2xl"
        loading="lazy"
        decoding="async"
        onError={(e) => handleImageError(e, '/images/banner-6.png')}
      />
    </motion.div>
  );
}
