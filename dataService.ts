export const fetchHistoricalData = async (days: number) => {
  // محاكاة بيانات تاريخية
  const data = [];
  const now = new Date();
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    const basePrice = 4500 + Math.random() * 300;
    const trend = Math.sin(i * 0.05) * 150;
    const noise = (Math.random() - 0.5) * 50;
    
    data.push({
      date: date.toISOString().split('T')[0],
      close: basePrice + trend + noise,
      type: 'historical'
    });
  }
  
  return data;
};