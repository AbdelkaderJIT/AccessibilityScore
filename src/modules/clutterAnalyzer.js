export const analyzeClutter = async (img) => {
  // Score 0-15
  if (!window.cv) {
    return { score: 10, suggestion: "OpenCV not loaded. Assumed neutral score.", details: {} };
  }
  
  const cv = window.cv;
  
  // Create an offscreen canvas to process
  const canvas = document.createElement('canvas');
  // Scale to standard size to ensure consistent edge counts regardless of input size
  const maxDim = 256;
  const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  let src = cv.imread(canvas);
  let gray = new cv.Mat();
  let edges = new cv.Mat();
  
  try {
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);
    // Use Canny edge detection
    cv.Canny(gray, edges, 50, 150, 3, false);
    
    let contours = new cv.MatVector();
    let hierarchy = new cv.Mat();
    cv.findContours(edges, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
    
    const contourCount = contours.size();
    
    let score = 0;
    let suggestion = "";

    // Ideal logos are simple, usually < 10-20 distinct main contours at this resolution
    if (contourCount < 15) {
      score = 15;
      suggestion = "Excellent simplicity. Logo uses clean, distinct shapes.";
    } else if (contourCount < 40) {
      score = 10;
      suggestion = "Good balance of detail and simplicity.";
    } else if (contourCount < 100) {
      score = 5;
      suggestion = "Logo contains many elements. Consider reducing decorative details.";
    } else {
      score = 0;
      suggestion = "Logo is highly complex/cluttered. Simplify to improve immediate recognition.";
    }

    // Cleanup
    src.delete(); gray.delete(); edges.delete(); contours.delete(); hierarchy.delete();

    return {
      score,
      suggestion,
      details: {
        edgeContours: contourCount
      }
    };
  } catch (e) {
    console.error("Clutter analysis failed:", e);
    // Cleanup on error
    try { src.delete(); gray.delete(); edges.delete(); } catch(err){}
    return { score: 10, suggestion: "Analysis failed. Assumed neutral score.", details: {} };
  }
};
