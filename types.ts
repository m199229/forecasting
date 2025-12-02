export enum AppState {
  IDLE = 'IDLE',
  LOADING_HISTORY = 'LOADING_HISTORY',
  THINKING = 'THINKING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export interface StockDataPoint {
  date: string;
  close: number;
  type: 'historical' | 'forecast';
}