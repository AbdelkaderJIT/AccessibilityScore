export const analyzeScale = async (img) => {
  // Score 0-10
  if (!window.cv) {
    return { score: 5, suggestion: "OpenCV not loaded. Assumed neutral score.", details: {} };
  }
  
  const cv = window.cv;
  
  const measureDetail = (scalePx) => {
    const canvas = document.createElement('canvas');
    const scale = scalePx / Math.max(img.width, img.height);
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    const ctx = canvas.getContext('2d');
    
    // Use good interpolation by drawing normally, browser does bilinear/bicubic
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    
    let src = cv.imread(canvas);
    let gray = new cv.Mat();
    let laplacian = new cv.Mat();
    let edges = new cv.Mat();
    let mean = new cv.Mat();
    let stdDev = new cv.Mat();

    try {
      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);
      
      // Calculate Laplacian Variance (blur detection)
      cv.Laplacian(gray, laplacian, cv.CV_64F, 1, 1, 0, cv.BORDER_DEFAULT);
      cv.meanStdDev(laplacian, mean, stdDev);
      const variance = stdDev.doubleAt(0, 0) * stdDev.doubleAt(0, 0);
      
      // Calculate Canny Edge Density (complexity/noise detection)
      cv.Canny(gray, edges, 50, 150, 3, false);
      const nonZero = cv.countNonZero(edges);
      const edgeDensity = nonZero / (canvas.width * canvas.height);
      
      src.delete(); gray.delete(); laplacian.delete(); edges.delete(); mean.delete(); stdDev.delete();
      
      return { variance, edgeDensity };
    } catch(e) {
      try { src.delete(); gray.delete(); laplacian.delete(); edges.delete(); mean.delete(); stdDev.delete(); } catch(err){}
      return { variance: 0, edgeDensity: 0 };
    }
  };

  const stat64 = measureDetail(64);
  const stat32 = measureDetail(32);
  const stat16 = measureDetail(16);

  let score = 0;
  let suggestion = "";

  // Strict check: if edge density at 64px is very high (> 12%), it's a photo or extremely noisy image, not a scalable logo.
  if (stat64.edgeDensity > 0.12) {
    score = 0;
    suggestion = "Image is too complex or photographic. A true logo should have clean, distinct shapes rather than noisy gradients.";
  } else if (stat16.variance > 100 && stat32.edgeDensity < 0.10) {
    score = 10;
    suggestion = "Excellent scalability. Edges remain distinct and clean even at 16px (favicon size).";
  } else if (stat32.variance > 50 && stat64.edgeDensity < 0.10) {
    score = 7;
    suggestion = "Good scalability, but some fine details may be lost at favicon sizes.";
  } else if (stat64.variance > 50) {
    score = 4;
    suggestion = "Logo loses significant detail at small sizes. Consider a simplified icon version.";
  } else {
    score = 2;
    suggestion = "Poor small-size scalability. Strongly recommend creating a dedicated small-size mark.";
  }

  return {
    score,
    suggestion,
    details: {
      var16: stat16.variance.toFixed(2),
      var32: stat32.variance.toFixed(2),
      var64: stat64.variance.toFixed(2),
      edgeDensity64px: (stat64.edgeDensity * 100).toFixed(1) + "%"
    }
  };
};
