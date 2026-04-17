import { getImageData } from '../utils/imageLoader';

export const analyzeSpacing = async (img) => {
  // Score 0-10
  const { canvas, imageData } = getImageData(img, 1.0); // original size
  const data = imageData.data;
  const width = canvas.width;
  const height = canvas.height;

  let minX = width, maxX = 0, minY = height, maxY = 0;
  let hasPixels = false;

  // Find bounding box
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const a = data[idx + 3];
      
      // using a threshold for non-transparent pixels
      if (a > 20) {
        hasPixels = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!hasPixels) {
    return { score: 0, suggestion: "Empty image detected.", details: {} };
  }

  const bbWidth = maxX - minX;
  const bbHeight = maxY - minY;
  
  // Calculate margins
  const topMargin = minY;
  const bottomMargin = height - maxY;
  const leftMargin = minX;
  const rightMargin = width - maxX;

  // Check centering (difference in margins)
  const xDiff = Math.abs(leftMargin - rightMargin) / width;
  const yDiff = Math.abs(topMargin - bottomMargin) / height;
  
  // Check breathing room (are elements too close to the edge?)
  const minMarginPercent = Math.min(topMargin, bottomMargin, leftMargin, rightMargin) / Math.max(width, height);

  let score = 10;
  let suggestion = "Excellent balance and appropriate spacing/padding.";

  if (xDiff > 0.1 || yDiff > 0.1) {
    score -= 3;
    suggestion = "Logo appears off-center within its container. Ensure equal padding.";
  }

  if (minMarginPercent < 0.02) {
    score -= 4;
    suggestion = "Logo is touching or very close to the edges. Add breathing room (padding).";
  } else if (minMarginPercent < 0.05) {
    score -= 2;
    suggestion = "Slightly tight margins. Consider adding slightly more padding.";
  }

  if (score < 0) score = 0;

  return {
    score,
    suggestion,
    details: {
      xOffset: (xDiff * 100).toFixed(1) + '%',
      yOffset: (yDiff * 100).toFixed(1) + '%',
      minMargin: (minMarginPercent * 100).toFixed(1) + '%'
    }
  };
};
