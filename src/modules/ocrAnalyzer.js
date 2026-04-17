import Tesseract from 'tesseract.js';
import { getImageData } from '../utils/imageLoader';

export const analyzeOCR = async (img) => {
  // Score 0-20
  let score = 0;
  let suggestion = "No text detected, ensuring logo communicates well visually.";
  
  try {
    // 1. Original Size
    const resultOriginal = await Tesseract.recognize(img.src, 'eng');
    const confOriginal = resultOriginal.data.confidence;
    const textOriginal = resultOriginal.data.text.trim();

    if (!textOriginal) {
      return { score: 20, suggestion: "No text detected. A purely visual logo is excellent for scaling.", details: { confidence: 0, text: "" } };
    }

    // 2. 64px Size
    const scale64 = 64 / Math.max(img.width, img.height);
    const { canvas: canvas64 } = getImageData(img, scale64);
    const result64 = await Tesseract.recognize(canvas64, 'eng');
    const conf64 = result64.data.confidence;

    // 3. 32px Size
    const scale32 = 32 / Math.max(img.width, img.height);
    const { canvas: canvas32 } = getImageData(img, scale32);
    const result32 = await Tesseract.recognize(canvas32, 'eng');
    const conf32 = result32.data.confidence;

    const avgConf = (confOriginal + conf64 + conf32) / 3;
    
    // Scale 0-100 confidence to 0-20 score
    score = (avgConf / 100) * 20;

    if (score < 10) {
      suggestion = "Use bolder or simpler typography. Text becomes unreadable at smaller sizes.";
    } else if (score < 16) {
      suggestion = "Text is generally readable, but could struggle on very small screens.";
    } else {
      suggestion = "Excellent typography readability across all scales.";
    }

    return {
      score: Math.round(score),
      suggestion,
      details: {
        textFound: textOriginal,
        originalConfidence: confOriginal,
        avgConfidence: avgConf
      }
    };

  } catch (err) {
    console.error("OCR Analysis failed:", err);
    return { score: 10, suggestion: "OCR failed to run. Assumed neutral score.", details: {} };
  }
};
