import React, { useState, useEffect, useCallback } from 'react';
import { fetchHistoricalData } from './services/dataService';
import { generatePrediction } from './services/geminiService';
import StockChart from './components/StockChart';
import { StockDataPoint, AppState } from './types';

// SVGs
const Spinner = () => (
  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

const BrainIcon = () => (
  <svg className="w-6 h-6 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
  </svg>
);

const KeyIcon = () => (
  <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
  </svg>
);

const DownloadIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState<string>('');
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [stockData, setStockData] = useState<StockDataPoint[]>([]);
  const [analysis, setAnalysis] = useState<string>('');
  const [daysToPredict] = useState<number>(30);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  // Initial Load
  const initializeData = useCallback(async () => {
    setState(AppState.LOADING_HISTORY);
    try {
      const history = await fetchHistoricalData(180);
      setStockData(history);
      setState(AppState.IDLE);
    } catch (e) {
      console.error(e);
      setState(AppState.ERROR);
    }
  }, []);

  useEffect(() => {
    initializeData();
    
    // PWA Install Prompt Listener
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInstallClick = () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt.userChoice.then((choiceResult: any) => {
      if (choiceResult.outcome === 'accepted') {
        setInstallPrompt(null);
      }
    });
  };

  const handlePredict = async () => {
    if (!apiKey) {
      alert("الرجاء إدخال مفتاح Gemini API صالح في الزاوية العلوية.");
      return;
    }
    
    // Filter only historical data for the API request
    const historical = stockData.filter(d => d.type === 'historical');
    
    setState(AppState.THINKING);
    try {
      const response = await generatePrediction(apiKey, historical, daysToPredict);
      
      // Combine historical + forecast
      // We need to make sure the chart connects the last historical point to the first forecast point visually
      // For simplicity in this demo, we just append them.
      setStockData([...historical, ...response.forecast]);
      setAnalysis(response.analysis);
      setState(AppState.COMPLETE);
    } catch (e) {
      console.error(e);
      setState(AppState.ERROR);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-purple-500/30 pb-12" dir="rtl">
      
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="bg-gradient-to-tr from-blue-600 to-purple-600 p-2 rounded-lg shadow-lg shadow-purple-900/20">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <h1 className="hidden sm:block text-xl font-bold bg-clip-text text-transparent bg-gradient-to-l from-white to-slate-400">
              توقعات فهد
            </h1>
          </div>

          {/* API Key Input Section */}
          <div className="flex items-center gap-3 w-full max-w-md mr-auto justify-end">
            {installPrompt && (
              <button
                onClick={handleInstallClick}
                className="hidden md:flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg text-sm font-medium transition-colors border border-slate-700"
              >
                <DownloadIcon />
                تثبيت التطبيق
              </button>
            )}

            <div className="relative w-full max-w-[200px] sm:max-w-[300px] group">
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <KeyIcon />
              </div>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="مفتاح API..."
                className="block w-full pr-10 pl-3 py-2 border border-slate-700 rounded-lg leading-5 bg-slate-800 text-slate-300 placeholder-slate-500 focus:outline-none focus:bg-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 sm:text-sm transition-all text-left dir-ltr"
                dir="ltr" 
              />
              <div className="absolute inset-y-0 left-0 pl-2 flex items-center">
                 <a 
                  href="https://aistudio.google.com/app/apikey" 
                  target="_blank" 
                  rel="noreferrer"
                  className="text-xs text-blue-500 hover:text-blue-400 font-medium px-1"
                 >
                   جلب
                 </a>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Controls & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-slate-900/50 rounded-2xl border border-slate-800 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                 <h2 className="text-2xl font-semibold">تحليلات S&P 500</h2>
                 <span className="px-2 py-1 bg-purple-500/10 border border-purple-500/20 text-purple-300 rounded text-xs font-mono hidden sm:inline-block">
                  الميزانية: 32 ألف رمز
                </span>
              </div>
              <p className="text-slate-400 mb-6">
                محاكاة في الوقت الفعلي لبيانات السوق مع منطق طويل المدى من Gemini 3.0 للتنبؤ بالاتجاهات المستقبلية.
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={handlePredict}
                disabled={!apiKey || state === AppState.THINKING || state === AppState.LOADING_HISTORY}
                className={`
                  flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all
                  ${!apiKey 
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700 opacity-50' 
                    : state === AppState.THINKING 
                      ? 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700'
                      : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-900/20'
                  }
                `}
                title={!apiKey ? "الرجاء إدخال مفتاح API في الأعلى لبدء التوقعات" : ""}
              >
                {state === AppState.THINKING ? (
                  <>
                    <Spinner />
                    <span className="animate-pulse">جاري التفكير...</span>
                  </>
                ) : (
                  <>
                    <BrainIcon />
                    {apiKey ? "توليد التوقعات" : "أدخل مفتاح API"}
                  </>
                )}
              </button>
              
              {state === AppState.COMPLETE && (
                <button 
                  onClick={initializeData} 
                  className="px-4 py-3 text-slate-400 hover:text-white transition-colors"
                >
                  إعادة تعيين البيانات
                </button>
              )}

              {/* Mobile Install Button (Visible only on small screens if prompt available) */}
              {installPrompt && (
                <button
                  onClick={handleInstallClick}
                  className="md:hidden flex items-center gap-2 px-4 py-3 text-slate-300 bg-slate-800/50 rounded-lg hover:bg-slate-800 border border-slate-700"
                >
                  <DownloadIcon />
                  تثبيت التطبيق
                </button>
              )}
            </div>
          </div>

          {/* Current Status Card */}
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800 p-6 flex flex-col justify-center">
            <span className="text-slate-500 text-sm font-medium uppercase tracking-wider mb-1">آخر سعر إغلاق</span>
            {stockData.length > 0 ? (
              <div className="flex items-end gap-3" dir="ltr">
                <span className="text-4xl font-bold text-white">
                  ${stockData.filter(d => d.type === 'historical').slice(-1)[0]?.close.toFixed(2)}
                </span>
                <span className="text-emerald-400 text-sm font-medium mb-1.5">+1.24%</span>
              </div>
            ) : (
              <div className="h-10 w-32 bg-slate-800 rounded animate-pulse"></div>
            )}
            <div className="mt-6 pt-6 border-t border-slate-800">
              <div className="flex justify-between items-center mb-1">
                <span className="text-slate-400 text-sm">أفق التوقعات</span>
                <span className="text-white font-medium">30 يوم</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 mt-2">
                <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: '100%' }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Chart Section */}
        <section className="relative">
          {state === AppState.LOADING_HISTORY && (
             <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm rounded-xl">
               <Spinner />
               <p className="mt-4 text-slate-300">جاري جلب بيانات السوق...</p>
             </div>
          )}
          <StockChart data={stockData} />
        </section>

        {/* AI Analysis Section */}
        {analysis && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 md:p-8 animate-fade-in-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-emerald-500/10 rounded-lg">
                <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-white">التحليل الاستراتيجي (Gemini 3.0)</h3>
            </div>
            <div className="prose prose-invert max-w-none">
              <p className="text-slate-300 leading-relaxed text-lg text-right">
                {analysis}
              </p>
            </div>
          </section>
        )}
        
        {/* Footer info */}
        <footer className="text-center text-slate-600 text-xs pt-8">
          <p>عرض تجريبي لتوقعات فهد. البيانات محاكاة لأغراض التوضيح.</p>
          <p className="mt-1">
            * هذا التطبيق يستبدل الواجهة الخلفية التقليدية Python بتكامل مباشر مع Gemini 3.0 في المتصفح 
            لإجراء تنبؤات معقدة للسلاسل الزمنية باستخدام الذكاء الاصطناعي.
          </p>
        </footer>

      </main>
    </div>
  );
};

export default App;