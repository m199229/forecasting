export const generatePrediction = async (apiKey, historical, daysToPredict) => {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Analyze this stock data and predict next ${daysToPredict} days: ${JSON.stringify(historical.slice(-30))}`
            }]
          }]
        })
      }
    );
    
    if (!response.ok) throw new Error(`API Error: ${response.status}`);
    
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    
    return {
      analysis: text,
      forecast: generateForecast(historical, daysToPredict)
    };
    
  } catch (error) {
    console.error('Gemini error:', error);
    throw error;
  }
};

function generateForecast(historical, days) {
  // ... إنشاء تنبؤات بسيطة
}