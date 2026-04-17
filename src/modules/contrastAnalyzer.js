import tinycolor from 'tinycolor2';
import { getImageData } from '../utils/imageLoader';

const getDominantColors = (imageData) => {
  const colorMap = {};
  const data = imageData.data;
  
  // Downsample heavily for speed
  for (let i = 0; i < data.length; i += 4 * 10) {
    const r = data[i];
    const g = data[i+1];
    const b = data[i+2];
    const a = data[i+3];
    
    // ignore highly transparent pixels
    if (a < 128) continue;

    // Quantize colors to group similar ones
    const qR = Math.round(r / 10) * 10;
    const qG = Math.round(g / 10) * 10;
    const qB = Math.round(b / 10) * 10;
    
    const key = `${qR},${qG},${qB}`;
    colorMap[key] = (colorMap[key] || 0) + 1;
  }

  const sortedColors = Object.entries(colorMap)
    .sort((a, b) => b[1] - a[1])
    .map(entry => {
      const [r, g, b] = entry[0].split(',').map(Number);
      return { color: tinycolor({r, g, b}), count: entry[1] };
    });

  return sortedColors;
};

export const analyzeContrast = async (img) => {
  // Score 0-20
  const { imageData } = getImageData(img, 0.5); // 50% scale for speed
  const colors = getDominantColors(imageData);

  if (colors.length < 2) {
    return {
      score: 20,
      suggestion: "Monochrome or single-color logo detected. Ensure it stands out against intended backgrounds.",
      details: { ratio: "N/A" }
    };
  }

  // Find the two most dominant colors that are distinct
  const bg = colors[0].color;
  let fg = colors[1].color;
  
  for (let i = 1; i < colors.length; i++) {
    const ratio = tinycolor.readability(bg, colors[i].color);
    if (ratio > 1.5) { // distinct enough
      fg = colors[i].color;
      break;
    }
  }

  const ratio = tinycolor.readability(bg, fg);
  
  // WCAG AAA normal text is 7:1, AA is 4.5:1. Large text is 3:1.
  // For logos, 3:1 is a good baseline, 4.5:1 is excellent.
  let score = 0;
  let suggestion = "";

  if (ratio >= 4.5) {
    score = 20;
    suggestion = "Excellent contrast between primary logo colors.";
  } else if (ratio >= 3.0) {
    score = 15;
    suggestion = "Good contrast, but could be improved for better visibility.";
  } else if (ratio >= 2.0) {
    score = 10;
    suggestion = "Low contrast. Consider darkening the foreground or lightening the background.";
  } else {
    score = 5;
    suggestion = "Increase foreground/background contrast. Colors blend together too much.";
  }

  return {
    score,
    suggestion,
    details: {
      ratio: ratio.toFixed(2),
      bgHex: bg.toHexString(),
      fgHex: fg.toHexString()
    }
  };
};
