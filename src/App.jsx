import React, { useState, useRef } from 'react';
import { UploadCloud, Image as ImageIcon, Activity, CheckCircle, AlertTriangle, FileDown, Loader2 } from 'lucide-react';
import { loadImage } from './utils/imageLoader';
import { runFullAnalysis } from './modules/analyzer';

const CircularProgress = ({ score, max, color }) => {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / max) * circumference;

  return (
    <div className="relative flex items-center justify-center w-24 h-24">
      <svg className="w-full h-full transform -rotate-90">
        <circle
          cx="48" cy="48" r={radius}
          className="text-slate-200 stroke-current"
          strokeWidth="8" fill="transparent"
        />
        <circle
          cx="48" cy="48" r={radius}
          className={`${color} stroke-current gauge-arc`}
          strokeWidth="8" fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-slate-800">{score}</span>
        <span className="text-xs text-slate-500">/ {max}</span>
      </div>
    </div>
  );
};

const CategoryCard = ({ title, score, max, suggestion, icon: Icon, delay }) => {
  const getScoreColor = (s, m) => {
    const ratio = s / m;
    if (ratio >= 0.8) return "text-emerald-500";
    if (ratio >= 0.5) return "text-amber-500";
    return "text-rose-500";
  };

  return (
    <div 
      className="glass-panel p-5 flex flex-col hover:-translate-y-1 transition-transform duration-300"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg bg-slate-100 ${getScoreColor(score, max)}`}>
            <Icon size={20} />
          </div>
          <h3 className="font-semibold text-slate-800">{title}</h3>
        </div>
        <div className="text-right">
          <span className={`text-lg font-bold ${getScoreColor(score, max)}`}>{score}</span>
          <span className="text-sm text-slate-400">/{max}</span>
        </div>
      </div>
      <div className="mt-auto pt-4 border-t border-slate-100">
        <p className="text-sm text-slate-600 leading-relaxed">{suggestion}</p>
      </div>
    </div>
  );
};

export default function App() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progressMsg, setProgressMsg] = useState("");
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected && selected.type.startsWith('image/')) {
      setFile(selected);
      setPreviewUrl(URL.createObjectURL(selected));
      setResults(null);
      setError(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const selected = e.dataTransfer.files[0];
    if (selected && selected.type.startsWith('image/')) {
      setFile(selected);
      setPreviewUrl(URL.createObjectURL(selected));
      setResults(null);
      setError(null);
    }
  };

  const startAnalysis = async () => {
    if (!file) return;
    setAnalyzing(true);
    setError(null);
    try {
      const img = await loadImage(file);
      const res = await runFullAnalysis(img, setProgressMsg);
      setResults(res);
    } catch (err) {
      setError("Failed to analyze image. Ensure OpenCV.js is loaded and try again.");
    } finally {
      setAnalyzing(false);
      setProgressMsg("");
    }
  };

  const exportReport = () => {
    if (!results) return;
    const reportData = JSON.stringify(results, null, 2);
    const blob = new Blob([reportData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logo-accessibility-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getRatingColor = (rating) => {
    switch (rating) {
      case 'Excellent': return 'text-emerald-500';
      case 'Good': return 'text-amber-500';
      default: return 'text-rose-500';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 md:p-12 font-sans">
      <div className="max-w-6xl mx-auto space-y-12">
        
        {/* Header */}
        <header className="text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-indigo-50 rounded-2xl mb-2 shadow-inner shadow-indigo-100">
            <Activity className="text-indigo-600 w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight">
            Logo <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">Accessibility</span> Score
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Upload your logo to receive a comprehensive accessibility and visibility score across 7 lightweight, specialized visual tests.
          </p>
        </header>

        {/* Main Content Area */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          
          {/* Upload & Preview Column */}
          <div className="lg:col-span-4 space-y-6">
            <div 
              className={`glass-panel p-8 text-center border-2 border-dashed transition-all duration-300 ${file ? 'border-indigo-200 bg-indigo-50/30' : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50'} cursor-pointer group rounded-3xl relative overflow-hidden`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input 
                type="file" ref={fileInputRef} className="hidden" 
                accept="image/png, image/jpeg, image/svg+xml"
                onChange={handleFileChange}
              />
              
              {!previewUrl ? (
                <div className="space-y-4">
                  <div className="w-16 h-16 mx-auto bg-slate-100 rounded-full flex items-center justify-center group-hover:scale-110 group-hover:bg-indigo-100 transition-all duration-300">
                    <UploadCloud className="w-8 h-8 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-700">Click or drag logo to upload</p>
                    <p className="text-sm text-slate-500 mt-1">PNG, JPG, or SVG (Max 5MB)</p>
                  </div>
                </div>
              ) : (
                <div className="relative group">
                  <div className="aspect-square w-full rounded-2xl overflow-hidden bg-white/50 border border-slate-100 shadow-sm flex items-center justify-center p-4">
                    <img src={previewUrl} alt="Logo preview" className="max-w-full max-h-full object-contain" />
                  </div>
                  <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl backdrop-blur-sm">
                    <p className="text-white font-medium flex items-center gap-2">
                      <UploadCloud size={18} /> Replace Image
                    </p>
                  </div>
                </div>
              )}
            </div>

            {previewUrl && (
              <button 
                onClick={startAnalysis}
                disabled={analyzing}
                className="w-full py-4 px-6 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-2xl font-semibold shadow-lg shadow-indigo-200 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="animate-spin w-5 h-5" />
                    {progressMsg || "Analyzing Logo..."}
                  </>
                ) : (
                  <>
                    <Activity className="w-5 h-5" />
                    Analyze Logo
                  </>
                )}
              </button>
            )}

            {error && (
              <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex gap-3 text-sm">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <p>{error}</p>
              </div>
            )}
          </div>

          {/* Results Column */}
          <div className="lg:col-span-8">
            {!results && !analyzing && (
              <div className="h-full glass-panel flex flex-col items-center justify-center p-12 text-center min-h-[400px]">
                <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-6 shadow-inner shadow-slate-200">
                  <ImageIcon className="w-10 h-10 text-slate-300" />
                </div>
                <h3 className="text-xl font-semibold text-slate-700 mb-2">Awaiting Image</h3>
                <p className="text-slate-500 max-w-sm">Upload a logo and click analyze to see its accessibility breakdown and suggestions.</p>
              </div>
            )}

            {analyzing && (
              <div className="h-full glass-panel flex flex-col items-center justify-center p-12 text-center min-h-[400px]">
                <div className="relative mb-8">
                  <div className="absolute inset-0 bg-indigo-200 rounded-full blur-xl opacity-50 animate-pulse"></div>
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg relative z-10 animate-spin" style={{ animationDuration: '3s' }}>
                    <div className="w-16 h-16 rounded-full border-4 border-indigo-50 border-t-indigo-600"></div>
                  </div>
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2 animate-pulse">{progressMsg}</h3>
                <p className="text-slate-500">Running localized vision processing and analysis engines...</p>
              </div>
            )}

            {results && !analyzing && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                
                {/* Score Dashboard Header */}
                <div className="glass-panel p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-8">
                  <div className="text-center md:text-left flex-1">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full text-sm font-medium text-slate-600 mb-4">
                      <CheckCircle size={16} className="text-emerald-500" /> Analysis Complete
                    </div>
                    <h2 className="text-3xl font-bold text-slate-900 mb-2">Overall Score</h2>
                    <p className={`text-xl font-medium ${getRatingColor(results.rating)}`}>
                      Rating: {results.rating}
                    </p>
                  </div>
                  
                  <div className="flex-shrink-0 relative">
                    <CircularProgress 
                      score={results.totalScore} 
                      max={results.maxScore} 
                      color={results.totalScore >= 70 ? 'text-emerald-500' : results.totalScore >= 50 ? 'text-amber-500' : 'text-rose-500'} 
                    />
                  </div>
                </div>

                {/* Categories Grid */}
                <div className="grid md:grid-cols-2 gap-4">
                  <CategoryCard 
                    title="Text Readability" 
                    score={results.categories.ocr.score} max={20}
                    suggestion={results.categories.ocr.suggestion}
                    icon={Activity} delay={100}
                  />
                  <CategoryCard 
                    title="Contrast" 
                    score={results.categories.contrast.score} max={20}
                    suggestion={results.categories.contrast.suggestion}
                    icon={Activity} delay={150}
                  />
                  <CategoryCard 
                    title="Color-Blind Safety" 
                    score={results.categories.colorBlind.score} max={15}
                    suggestion={results.categories.colorBlind.suggestion}
                    icon={Activity} delay={200}
                  />
                  <CategoryCard 
                    title="Simplicity / Clutter" 
                    score={results.categories.clutter.score} max={15}
                    suggestion={results.categories.clutter.suggestion}
                    icon={Activity} delay={250}
                  />
                  <CategoryCard 
                    title="Grayscale Recognition" 
                    score={results.categories.grayscale.score} max={10}
                    suggestion={results.categories.grayscale.suggestion}
                    icon={Activity} delay={300}
                  />
                  <CategoryCard 
                    title="Balance & Spacing" 
                    score={results.categories.spacing.score} max={10}
                    suggestion={results.categories.spacing.suggestion}
                    icon={Activity} delay={350}
                  />
                  <CategoryCard 
                    title="Small Size Scalability" 
                    score={results.categories.scale.score} max={10}
                    suggestion={results.categories.scale.suggestion}
                    icon={Activity} delay={400}
                  />
                </div>

                <div className="flex justify-end">
                  <button 
                    onClick={exportReport}
                    className="px-6 py-3 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-indigo-600 rounded-xl font-medium shadow-sm transition-colors flex items-center gap-2"
                  >
                    <FileDown size={18} /> Export Full Report
                  </button>
                </div>

              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
