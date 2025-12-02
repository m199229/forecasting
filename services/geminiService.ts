import { GoogleGenAI, Type, Schema } from "@google/genai";
import { StockDataPoint, PredictionResponse } from '../types';

export const generatePrediction = async (
  apiKey: string,
  history: StockDataPoint[],
  daysToPredict: number = 30
): Promise<PredictionResponse> => {
  
  const ai = new GoogleGenAI({ apiKey });

  // Prepare a concise version of history to save tokens while giving context
  // We take the last 60 days for trend analysis
  const recentHistory = history.slice(-60).map(d => ({ date: d.date, close: d.close }));
  const lastDate = new Date(recentHistory[recentHistory.length - 1].date);

  const prompt = `
    You are an expert financial analyst and data scientist. 
    Analyze the following recent historical closing prices for the S&P 500 (SPX).
    
    Historical Data (Last 60 days):
    ${JSON.stringify(recentHistory)}

    Your task:
    1. Analyze the trend, volatility, and momentum.
    2. Predict the closing price for the next ${daysToPredict} days starting after ${lastDate.toISOString().split('T')[0]}.
    3. Provide a brief strategic analysis of why you predicted this movement.
    4. Calculate a simplified 95% confidence interval (lowerBound and upperBound) for each day.

    IMPORTANT: Provide the 'analysis' text entirely in ARABIC language.
    This task requires deep reasoning about market cycles.
  `;

  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      analysis: {
        type: Type.STRING,
        description: "A brief textual analysis of the market trend and prediction logic in Arabic."
      },
      forecast: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            date: { type: Type.STRING, description: "YYYY-MM-DD format" },
            close: { type: Type.NUMBER, description: "Predicted closing price" },
            lowerBound: { type: Type.NUMBER, description: "Lower confidence interval" },
            upperBound: { type: Type.NUMBER, description: "Upper confidence interval" }
          },
          required: ["date", "close", "lowerBound", "upperBound"]
        }
      }
    },
    required: ["analysis", "forecast"]
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', // REQUIRED: Using the advanced thinking model
      contents: prompt,
      config: {
        thinkingConfig: {
          thinkingBudget: 32768, // MAX thinking budget for complex analysis
        },
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No response from AI");

    const parsedData = JSON.parse(jsonText);
    
    // Post-process to ensure types are correct
    const forecastPoints: StockDataPoint[] = parsedData.forecast.map((p: any) => ({
      ...p,
      type: 'forecast'
    }));

    return {
      forecast: forecastPoints,
      analysis: parsedData.analysis
    };

  } catch (error) {
    console.error("Gemini Prediction Error:", error);
    throw error;
  }
};