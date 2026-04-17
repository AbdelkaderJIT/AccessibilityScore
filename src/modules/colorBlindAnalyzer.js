import blinder from 'color-blind';
import tinycolor from 'tinycolor2';
import { getImageData } from '../utils/imageLoader';

const getDominantColors = (imageData) => {
  const colorMap = {};
  const data = imageData.data;
  
  for (let i = 0; i < data.length; i += 4 * 20) {
    const r = data[i], g = data[i+1], b = data[i+2], a = data[i+3];
    if (a < 128) continue;
    
    const qR = Math.round(r / 20) * 20;
    const qG = Math.round(g / 20) * 20;
    const qB = Math.round(b / 20) * 20;
    
    const key = `${qR},${qG},${qB}`;
    colorMap[key] = (colorMap[key] || 0) + 1;
  }

  return Object.entries(colorMap)
    .sort((a, b) => b[1] - a[1])
    .map(entry => {
      const [r, g, b] = entry[0].split(',').map(Number);
      return { hex: tinycolor({r, g, b}).toHexString() };
    });
};

export const analyzeColorBlindness = async (img) => {
  // Score 0-15
  const { imageData } = getImageData(img, 0.3); // Scale down heavily
  const colors = getDominantColors(imageData);

  // Filter colors that make up at least 1% of the image
  const totalPixels = imageData.width * imageData.height;
  // Approximation of pixels based on sampling step 4 * 20 in getDominantColors
  // Actually getDominantColors doesn't return count, let's just use the length of colors array
  
  if (colors.length < 2) {
    return { score: 15, suggestion: "Monochrome logo is naturally color-blind safe.", details: {} };
  }

  // Strict check: if there are way too many distinct quantized colors, it's a photo, not a logo.
  if (colors.length > 30) {
    return { 
      score: 0, 
      suggestion: "Image contains too many colors (photorealistic or heavy gradients). A logo should use a limited palette to be accessible.", 
      details: { distinctColorsFound: colors.length } 
    };
  }

  let bgHex = colors[0].hex;
  let minRatio = Infinity;
  let worstOrigRatio = Infinity;
  let fgHuesTested = 0;

  const testVision = (type, c1, c2) => {
    const simBg = blinder[type](c1);
    const simFg = blinder[type](c2);
    return tinycolor.readability(simBg, simFg);
  };

  // Test background against up to 3 major foreground colors
  for (let i = 1; i < Math.min(colors.length, 4); i++) {
    const fgHex = colors[i].hex;
    const origRatio = tinycolor.readability(bgHex, fgHex);
    
    // Only test foreground colors that originally had some contrast with the background
    if (origRatio > 1.5) {
      fgHuesTested++;
      if (origRatio < worstOrigRatio) worstOrigRatio = origRatio;
      
      const protRatio = testVision('protanopia', bgHex, fgHex);
      const deutRatio = testVision('deuteranopia', bgHex, fgHex);
      const tritRatio = testVision('tritanopia', bgHex, fgHex);

      const localMin = Math.min(protRatio, deutRatio, tritRatio);
      if (localMin < minRatio) minRatio = localMin;
    }
  }

  if (fgHuesTested === 0) {
    minRatio = 1; // Fails immediately if no foreground color stands out initially
  }

  let score = 0;
  let suggestion = "";

  if (minRatio >= 3.0) {
    score = 15;
    suggestion = "Excellent color-blind safety. Contrast remains high for all vision types.";
  } else if (minRatio >= 2.0) {
    score = 10;
    suggestion = "Good color-blind safety, though some distinguishability is lost.";
  } else if (minRatio >= 1.2) {
    score = 5;
    suggestion = "Avoid relying on red/green separation. Contrast drops significantly for some vision types.";
  } else {
    score = 0;
    suggestion = "Colors become indistinguishable for color-blind users. Increase lightness contrast.";
  }

  return {
    score,
    suggestion,
    details: {
      originalWorstRatio: worstOrigRatio === Infinity ? "N/A" : worstOrigRatio.toFixed(2),
      worstSimulatedRatio: minRatio === Infinity ? "N/A" : minRatio.toFixed(2),
      distinctColors: colors.length
    }
  };
};
