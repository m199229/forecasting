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
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [useMockData, setUseMockData] = useState<boolean>(false);
  const [debugInfo, setDebugInfo] = useState<string>('');

  // تحقق من الاتصال بالإنترنت
  useEffect(() => {
    const updateOnlineStatus = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      console.log('✅ متصل بالإنترنت؟', online);
      
      if (!online) {
        setDebugInfo(prev => prev + '\n🔴 فقدان الاتصال بالإنترنت');
      }
    };

    updateOnlineStatus();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  // Initial Load
  const initializeData = useCallback(async () => {
    if (!isOnline) {
      alert("⚠️ لا يمكن تحميل البيانات بدون اتصال بالإنترنت");
      setState(AppState.ERROR);
      return;
    }

    setState(AppState.LOADING_HISTORY);
    setDebugInfo('🔄 جاري تحميل البيانات التاريخية...');
    
    try {
      const history = await fetchHistoricalData(180);
      setStockData(history);
      setState(AppState.IDLE);
      setDebugInfo(prev => prev + '\n✅ تم تحميل البيانات التاريخية بنجاح');
    } catch (e) {
      console.error(e);
      setState(AppState.ERROR);
      setDebugInfo(prev => prev + '\n❌ فشل تحميل البيانات التاريخية');
    }
  }, [isOnline]);

  useEffect(() => {
    if (isOnline) {
      initializeData();
    }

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
    // التحقق من الاتصال أولاً
    if (!isOnline) {
      alert("⚠️ لا يوجد اتصال بالإنترنت. تحقق من الشبكة وحاول مرة أخرى.");
      setDebugInfo(prev => prev + '\n🔴 محاولة تنبؤ بدون اتصال بالإنترنت');
      return;
    }

    // إذا كان المستخدم يريد بيانات تجريبية أو API Key غير صالح
    if (useMockData || !apiKey || apiKey.trim().length < 20) {
      setState(AppState.THINKING);
      setDebugInfo('🔄 وضع الاختبار: جاري توليد بيانات تجريبية...');
      
      setTimeout(() => {
        const historical = stockData.filter(d => d.type === 'historical');
        const lastPrice = historical.length > 0 ? historical[historical.length - 1].close : 4500;
        
        const mockResponse = {
          analysis: `📊 **تحليل تجريبي** (وضع الاختبار)
          
          بناءً على تحليل ${historical.length} نقطة بيانات:
          - الاتجاه العام: صعودي مع تقلبات متوسطة
          - الدعم الرئيسي: ${(lastPrice * 0.95).toFixed(2)}
          - المقاومة: ${(lastPrice * 1.05).toFixed(2)}
          - التوصية: مراقبة الاختراقات فوق ${(lastPrice * 1.03).toFixed(2)}
          
          ⚠️ **ملاحظة**: هذا تحليل تجريبي. للحصول على تحليل حقيقي من Gemini AI، أدخل مفتاح API صالح من https://aistudio.google.com/app/apikey`,
          
          forecast: [...Array(daysToPredict)].map((_, i) => ({
            date: new Date(Date.now() + (i + 1) * 86400000).toISOString().split('T')[0],
            close: lastPrice + (Math.random() - 0.5) * 100,
            type: 'forecast' as const
          }))
        };
        
        setStockData([...historical, ...mockResponse.forecast]);
        setAnalysis(mockResponse.analysis);
        setState(AppState.COMPLETE);
        setDebugInfo(prev => prev + '\n✅ تم توليد تحليل تجريبي بنجاح');
      }, 1500);
      return;
    }
    
    // التحقق من صحة API Key
    if (!apiKey.startsWith('AIza')) {
      alert("❌ مفتاح API غير صالح. يجب أن يبدأ بـ AIza");
      return;
    }
    
    // Filter only historical data for the API request
    const historical = stockData.filter(d => d.type === 'historical');
    
    if (historical.length === 0) {
      alert("📊 لا توجد بيانات تاريخية للتحليل.");
      return;
    }
    
    setState(AppState.THINKING);
    setDebugInfo('🔄 جاري الاتصال بـ Gemini AI...');
    
    // إضافة timeout لتجنب التجميد
    const timeoutId = setTimeout(() => {
      if (state === AppState.THINKING) {
        alert("⏳ العملية تستغرق وقتاً طويلاً. تحقق من اتصال الإنترنت أو حاول استخدام وضع الاختبار.");
        setState(AppState.IDLE);
        setDebugInfo(prev => prev + '\n⏰ انتهت مهلة الطلب');
      }
    }, 45000);

    try {
      setDebugInfo('📡 جاري إرسال الطلب إلى Gemini API...');
      const response = await generatePrediction(apiKey, historical, daysToPredict);
      clearTimeout(timeoutId);
      
      // Combine historical + forecast
      setStockData([...historical, ...response.forecast]);
      setAnalysis(response.analysis);
      setState(AppState.COMPLETE);
      setDebugInfo(prev => prev + '\n✅ تم الحصول على تحليل من Gemini بنجاح');
    } catch (error: any) {
      clearTimeout(timeoutId);
      console.error('Prediction error:', error);
      
      let errorMessage = "❌ فشل في التنبؤ. ";
      
      if (error.message?.includes('Failed to fetch')) {
        errorMessage += "مشكلة في الاتصال بالإنترنت أو بالخادم.";
      } else if (error.message?.includes('401') || error.message?.includes('403')) {
        errorMessage += "مفتاح API غير صالح أو منتهي الصلاحية.";
      } else if (error.message?.includes('quota')) {
        errorMessage += "تم تجاوز الحد المسموح لـ API.";
      } else if (error.message?.includes('network')) {
        errorMessage += "مشكلة في الشبكة. تحقق من اتصالك.";
      } else {
        errorMessage += `خطأ: ${error.message || 'غير معروف'}`;
      }
      
      alert(errorMessage);
      setState(AppState.ERROR);
      setDebugInfo(prev => prev + `\n❌ خطأ في API: ${error.message}`);
      
      // اقتراح استخدام وضع الاختبار
      if (confirm("هل تريد تجربة وضع الاختبار بالبيانات التجريبية؟")) {
        setUseMockData(true);
        setTimeout(() => handlePredict(), 500);
      }
    }
  };

  // دالة لتنزيل التقرير
  const downloadReport = () => {
    if (stockData.length === 0) return;
    
    const historical = stockData.filter(d => d.type === 'historical');
    const forecast = stockData.filter(d => d.type === 'forecast');
    
    const report = `
تقرير تحليل الأسهم - توقعات فهد
التاريخ: ${new Date().toLocaleDateString('ar-SA')}
========================================

📊 البيانات التاريخية (آخر ${historical.length} يوم):
${historical.map(d => `${d.date}: $${d.close.toFixed(2)}`).join('\n')}

🔮 التوقعات المستقبلية (${forecast.length} يوم القادمة):
${forecast.map(d => `${d.date}: $${d.close.toFixed(2)} (متوقع)`).join('\n')}

📈 التحليل:
${analysis || 'لا يوجد تحليل متاح'}

📊 ملخص:
- آخر سعر إغلاق: $${historical[historical.length - 1]?.close.toFixed(2) || 'N/A'}
- عدد أيام التوقع: ${daysToPredict}
- حالة الاتصال: ${isOnline ? 'متصل' : 'غير متصل'}
- وضع التشغيل: ${useMockData ? 'تجريبي' : 'حقيقي (Gemini AI)'}
    `;
    
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock-report-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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

          {/* مؤشر حالة الاتصال */}
          <div className={`hidden sm:flex items-center gap-2 px-3 py-1 rounded-full ${isOnline ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
            <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
            <span className="text-sm font-medium">
              {isOnline ? '🟢 متصل' : '🔴 غير متصل'}
            </span>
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

            {/* زر تبديل وضع الاختبار */}
            <button
              onClick={() => setUseMockData(!useMockData)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors border ${useMockData ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'}`}
              title={useMockData ? 'وضع الاختبار مفعل' : 'وضع الاختبار معطل'}
            >
              {useMockData ? '🔧 تجريبي' : '🤖 حقيقي'}
            </button>

            <div className="relative w-full max-w-[200px] sm:max-w-[300px] group">
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <KeyIcon />
              </div>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="مفتاح Gemini API..."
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
                   جلب مفتاح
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
                 <h2 className="text-2xl font-semibold">تحليلات S&P 500 باستخدام الذكاء الاصطناعي</h2>
                 <div className="flex items-center gap-2">
                   <span className={`px-2 py-1 rounded text-xs font-mono ${useMockData ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 'bg-purple-500/10 text-purple-300 border border-purple-500/20'}`}>
                    {useMockData ? 'وضع الاختبار' : 'Gemini AI'}
                   </span>
                 </div>
              </div>
              <p className="text-slate-400 mb-6">
                نظام تنبؤ متقدم للأسواق المالية باستخدام Gemini AI للتحليل والتوقعات المستقبلية.
                {!isOnline && <span className="text-red-400 block mt-2">⚠️ أنت غير متصل بالإنترنت</span>}
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={handlePredict}
                disabled={(!apiKey && !useMockData) || state === AppState.THINKING || state === AppState.LOADING_HISTORY || !isOnline}
                className={`
                  flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all
                  ${(!apiKey && !useMockData) || !isOnline
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700 opacity-50' 
                    : state === AppState.THINKING 
                      ? 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700'
                      : useMockData
                        ? 'bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 text-white shadow-lg shadow-yellow-900/20'
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-900/20'
                  }
                `}
                title={!isOnline ? "تحقق من اتصال الإنترنت" : (!apiKey && !useMockData) ? "أدخل مفتاح API أو شغل وضع الاختبار" : ""}
              >
                {state === AppState.THINKING ? (
                  <>
                    <Spinner />
                    <span className="animate-pulse">
                      {useMockData ? 'جاري التحليل...' : 'Gemini AI يفكر...'}
                    </span>
                  </>
                ) : (
                  <>
                    <BrainIcon />
                    {useMockData ? 'تحليل تجريبي' : (apiKey ? 'تحليل بـ Gemini AI' : 'أدخل مفتاح API')}
                  </>
                )}
              </button>
              
              <div className="flex gap-2">
                {state === AppState.COMPLETE && (
                  <button 
                    onClick={downloadReport}
                    className="flex items-center gap-2 px-4 py-3 text-slate-300 bg-slate-800/50 rounded-lg hover:bg-slate-800 border border-slate-700"
                  >
                    <DownloadIcon />
                    تنزيل التقرير
                  </button>
                )}
                
                {state === AppState.COMPLETE && (
                  <button 
                    onClick={initializeData} 
                    className="px-4 py-3 text-slate-400 hover:text-white transition-colors border border-slate-700 rounded-lg hover:border-slate-600"
                  >
                    إعادة تحميل
                  </button>
                )}

                {/* زر تصحيح */}
                <button 
                  onClick={() => {
                    console.log('Debug Info:', debugInfo);
                    alert('تم نسخ معلومات التصحيح إلى الكونسول');
                  }}
                  className="px-3 py-2 text-xs text-slate-500 hover:text-slate-300 border border-slate-800 rounded-lg"
                  title="معلومات التصحيح"
                >
                  🔧
                </button>
              </div>
            </div>
          </div>

          {/* Current Status Card */}
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800 p-6 flex flex-col justify-center">
            <div className="space-y-4">
              <div>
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
              </div>
              
              <div className="pt-4 border-t border-slate-800">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-slate-400 text-sm">أفق التوقعات</span>
                  <span className="text-white font-medium">{daysToPredict} يوم</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 mt-2">
                  <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: '100%' }}></div>
                </div>
              </div>
              
              <div className="pt-4 border-t border-slate-800">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 text-sm">نقاط البيانات</span>
                  <span className="text-white font-medium">{stockData.length}</span>
                </div>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-slate-400 text-sm">الحالة</span>
                  <span className={`text-xs px-2 py-1 rounded ${isOnline ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                    {isOnline ? 'متصل' : 'غير متصل'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Chart Section */}
        <section className="relative">
          {state === AppState.LOADING_HISTORY && (
             <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm rounded-xl">
               <Spinner />
               <p className="mt-4 text-slate-300">جاري تحميل بيانات السوق...</p>
             </div>
          )}
          
          {!isOnline && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm rounded-xl">
              <div className="text-center p-8 max-w-md">
                <div className="w-16 h-16 mx-auto mb-4 text-red-500">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-white mb-2">لا يوجد اتصال بالإنترنت</h3>
                <p className="text-slate-400 mb-4">التطبيق يحتاج إلى اتصال بالإنترنت لتحميل البيانات.</p>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  إعادة تحميل الصفحة
                </button>
              </div>
            </div>
          )}
          
          <StockChart data={stockData} />
        </section>

        {/* AI Analysis Section */}
        {analysis && (
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 md:p-8 animate-fade-in-up">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/10 rounded-lg">
                  <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-white">
                  التحليل الاستراتيجي {useMockData ? '(وضع الاختبار)' : '(Gemini AI)'}
                </h3>
              </div>
              <span className="text-xs text-slate-500">
                {new Date().toLocaleDateString('ar-SA')}
              </span>
            </div>
            <div className="prose prose-invert max-w-none">
              <div className="bg-slate-800/50 rounded-lg p-4 mb-4">
                <p className="text-slate-300 leading-relaxed text-lg text-right whitespace-pre-line">
                  {analysis}
                </p>
              </div>
              
              {useMockData && (
                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 mt-4">
                  <p className="text-yellow-400 text-sm text-right">
                    ⚠️ هذا تحليل تجريبي. للحصول على تحليل حقيقي باستخدام الذكاء الاصطناعي Gemini، 
                    أدخل مفتاح API صالح من{' '}
                    <a 
                      href="https://aistudio.google.com/app/apikey" 
                      target="_blank" 
                      rel="noreferrer"
                      className="text-blue-400 hover:text-blue-300 underline"
                    >
                      Google AI Studio
                    </a>
                  </p>
                </div>
              )}
            </div>
          </section>
        )}
        
        {/* معلومات للمطورين */}
        {process.env.NODE_ENV === 'development' && (
          <div className="bg-slate-900/30 border border-slate-800 rounded-xl p-4">
            <details>
              <summary className="cursor-pointer text-slate-400 text-sm">🔧 معلومات التصحيح (للمطورين)</summary>
              <pre className="mt-2 text-xs text-slate-500 overflow-auto max-h-40">
                {debugInfo || 'لا توجد معلومات تصريف حتى الآن'}
              </pre>
            </details>
          </div>
        )}
        
        {/* Footer info */}
        <footer className="text-center text-slate-600 text-xs pt-8 space-y-2">
          <p>تطبيق توقعات فهد للأسواق المالية - إصدار 1.0.0</p>
          <p className="text-slate-700">
            💡 <strong>نصيحة:</strong> {useMockData 
              ? 'جرب وضع Gemini AI للحصول على تحليل ذكي حقيقي!' 
              : 'يمكنك استخدام وضع الاختبار إذا لم يكن لديك مفتاح API'}
          </p>
          <div className="flex justify-center gap-4 mt-4">
            <a 
              href="https://aistudio.google.com/app/apikey" 
              target="_blank" 
              rel="noreferrer"
              className="text-blue-500 hover:text-blue-400 text-sm"
            >
              احصل على مفتاح Gemini API
            </a>
            <button 
              onClick={() => setUseMockData(!useMockData)}
              className="text-slate-500 hover:text-slate-400 text-sm"
            >
              {useMockData ? 'التبديل إلى الوضع الحقيقي' : 'التبديل إلى وضع الاختبار'}
            </button>
          </div>
        </footer>

      </main>
    </div>
  );
};

export default App;