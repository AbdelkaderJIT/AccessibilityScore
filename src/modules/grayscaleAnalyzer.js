import { getImageData } from '../utils/imageLoader';

export const analyzeGrayscale = async (img) => {
  // Score 0-10
  const { imageData } = getImageData(img, 0.5); // scale down for speed
  const data = imageData.data;
  
  let lumSum = 0;
  let lumSqSum = 0;
  let validPixels = 0;
  const buckets = new Array(10).fill(0);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i+1], b = data[i+2], a = data[i+3];
    if (a < 128) continue; // ignore transparent
    
    // Relative luminance (0 - 255)
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    lumSum += lum;
    lumSqSum += lum * lum;
    validPixels++;
    
    // Bucket the luminance into 10 bins
    const bucketIdx = Math.min(9, Math.floor(lum / 25.6));
    buckets[bucketIdx]++;
  }

  if (validPixels === 0) {
    return { score: 0, suggestion: "Image is entirely transparent.", details: {} };
  }

  const meanLum = lumSum / validPixels;
  const variance = (lumSqSum / validPixels) - (meanLum * meanLum);
  const stdDev = Math.sqrt(variance);

  // Count how many buckets have a significant portion of pixels (> 3%)
  const significantBuckets = buckets.filter(count => (count / validPixels) > 0.03).length;

  let score = 0;
  let suggestion = "";

  // Strict checks: A true logo should have very few distinct luminance buckets (solid shapes).
  // A photo or complex gradient will have many significant buckets.
  if (significantBuckets > 5) {
    score = 0;
    suggestion = "Image contains too many varying shades (photorealistic or complex gradients). It will lose definition in grayscale.";
  } else if (stdDev > 50) {
    score = 10;
    suggestion = "Excellent grayscale contrast. Logo uses solid distinct shades and remains highly recognizable.";
  } else if (stdDev > 30) {
    score = 7;
    suggestion = "Good grayscale contrast, though some details may blend.";
  } else if (stdDev > 15) {
    score = 4;
    suggestion = "Low grayscale contrast. Details are likely lost when colors are removed.";
  } else {
    score = 0;
    suggestion = "Logo relies entirely on color hue. Convert to a single strong color or increase lightness differences.";
  }

  return {
    score,
    suggestion,
    details: {
      luminanceStdDev: stdDev.toFixed(2),
      distinctShades: significantBuckets
    }
  };
};
