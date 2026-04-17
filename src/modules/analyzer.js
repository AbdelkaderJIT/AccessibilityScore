import { analyzeOCR } from './ocrAnalyzer';
import { analyzeContrast } from './contrastAnalyzer';
import { analyzeColorBlindness } from './colorBlindAnalyzer';
import { analyzeClutter } from './clutterAnalyzer';
import { analyzeGrayscale } from './grayscaleAnalyzer';
import { analyzeSpacing } from './spacingAnalyzer';
import { analyzeScale } from './scaleAnalyzer';

export const runFullAnalysis = async (img, progressCallback) => {
  const results = {};
  let totalScore = 0;
  let maxScore = 100;

  try {
    progressCallback("Analyzing text readability...");
    results.ocr = await analyzeOCR(img);
    totalScore += results.ocr.score;

    progressCallback("Analyzing contrast...");
    results.contrast = await analyzeContrast(img);
    totalScore += results.contrast.score;

    progressCallback("Analyzing color-blind safety...");
    results.colorBlind = await analyzeColorBlindness(img);
    totalScore += results.colorBlind.score;

    progressCallback("Analyzing simplicity and clutter...");
    results.clutter = await analyzeClutter(img);
    totalScore += results.clutter.score;

    progressCallback("Analyzing grayscale recognition...");
    results.grayscale = await analyzeGrayscale(img);
    totalScore += results.grayscale.score;

    progressCallback("Analyzing balance and spacing...");
    results.spacing = await analyzeSpacing(img);
    totalScore += results.spacing.score;

    progressCallback("Analyzing small-size scalability...");
    results.scale = await analyzeScale(img);
    totalScore += results.scale.score;

    progressCallback("Finalizing results...");

    let rating = "";
    if (totalScore >= 85) rating = "Excellent";
    else if (totalScore >= 70) rating = "Good";
    else if (totalScore >= 50) rating = "Needs Improvement";
    else rating = "Poor";

    return {
      totalScore,
      maxScore,
      rating,
      categories: results
    };
  } catch (error) {
    console.error("Analysis error:", error);
    throw error;
  }
};
