export interface StockDataPoint {
  date: string;
  close: number;
  open?: number;
  high?: number;
  low?: number;
  type: 'historical' | 'forecast';
  lowerBound?: number; // For confidence intervals
  upperBound?: number; // For confidence intervals
}

export interface PredictionRequest {
  history: StockDataPoint[];
  days: number;
}

export interface PredictionResponse {
  forecast: StockDataPoint[];
  analysis: string;
}

export enum AppState {
  IDLE = 'IDLE',
  LOADING_HISTORY = 'LOADING_HISTORY',
  THINKING = 'THINKING', // Specific state for Gemini Thinking Mode
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}
