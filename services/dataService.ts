import { StockDataPoint } from '../types';

// In a real production environment with a backend, we would proxy the request to livecharts.co.uk.
// Since this is a client-side demo and CORS blocks direct external fetches, we simulate realistic S&P 500 movement.
export const fetchHistoricalData = async (days = 180): Promise<StockDataPoint[]> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const data: StockDataPoint[] = [];
      let currentPrice = 4500; // Approx SPX start
      const now = new Date();
      
      // Generate past data
      for (let i = days; i > 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        
        // Random walk with drift
        const change = (Math.random() - 0.48) * 50; 
        currentPrice += change;
        
        // Ensure strictly positive
        currentPrice = Math.max(currentPrice, 100);

        data.push({
          date: date.toISOString().split('T')[0],
          close: parseFloat(currentPrice.toFixed(2)),
          type: 'historical',
          open: parseFloat((currentPrice - (Math.random() * 20)).toFixed(2)),
          high: parseFloat((currentPrice + (Math.random() * 30)).toFixed(2)),
          low: parseFloat((currentPrice - (Math.random() * 30)).toFixed(2))
        });
      }
      resolve(data);
    }, 800); // Simulate network latency
  });
};
