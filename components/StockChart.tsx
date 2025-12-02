import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend
} from 'recharts';
import { StockDataPoint } from '../types';

interface StockChartProps {
  data: StockDataPoint[];
}

const StockChart: React.FC<StockChartProps> = ({ data }) => {
  // Calculate domain for Y-Axis
  const minPrice = Math.min(...data.map(d => d.low || d.close || 0)) * 0.95;
  const maxPrice = Math.max(...data.map(d => d.high || d.close || 0)) * 1.05;

  // Find the split point (last historical data point)
  // We reverse a copy of the array to find the last occurrence efficiently
  const lastHistoricalData = [...data].reverse().find(d => d.type === 'historical');
  const splitDate = lastHistoricalData ? lastHistoricalData.date : null;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      // payload order depends on the chart definition order
      // We look for the main price payload
      const pointPayload = payload.find((p: any) => p.name === 'السعر');
      const point = pointPayload ? pointPayload.payload : payload[0].payload;

      return (
        <div className="bg-slate-800 border border-slate-700 p-3 rounded shadow-xl text-xs text-right" dir="rtl">
          <p className="font-bold text-slate-200 mb-1">{label}</p>
          <p className="text-blue-400">السعر: ${point.close?.toFixed(2)}</p>
          {point.type === 'forecast' && (
             <div className="mt-1 border-t border-slate-700 pt-1">
               <p className="text-emerald-400">توقعات الذكاء الاصطناعي</p>
               {point.lowerBound && point.upperBound && (
                  <p className="text-slate-400">
                    المدى: ${point.lowerBound.toFixed(2)} - ${point.upperBound.toFixed(2)}
                  </p>
               )}
             </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-[500px] bg-slate-900/50 rounded-xl border border-slate-800 p-4" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorMain" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
            </linearGradient>
          </defs>
          
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          
          <XAxis 
            dataKey="date" 
            stroke="#64748b" 
            tick={{fontSize: 12}} 
            tickFormatter={(value) => {
              const d = new Date(value);
              return `${d.getMonth()+1}/${d.getDate()}`;
            }}
          />
          
          <YAxis 
            domain={[minPrice, maxPrice]} 
            stroke="#64748b" 
            tick={{fontSize: 12}}
            tickFormatter={(val) => `$${val}`}
            orientation="left" 
          />
          
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ paddingTop: '20px', fontFamily: 'Cairo' }}/>

          {/* Confidence Interval Band (Only renders where bounds exist) */}
          <Area
            type="monotone"
            dataKey={(d) => d.lowerBound && d.upperBound ? [d.lowerBound, d.upperBound] : [d.close, d.close]}
            stroke="none"
            fill="#10b981"
            fillOpacity={0.15}
            name="نطاق الثقة"
            connectNulls={true}
          />

          {/* Single Continuous Curve for Price */}
          <Area 
            type="monotone" 
            dataKey="close" 
            stroke="#3b82f6" 
            strokeWidth={3}
            fill="url(#colorMain)" 
            name="السعر"
            animationDuration={1500}
          />

          {/* Vertical Separator Line at 'Today' */}
          {splitDate && (
            <ReferenceLine 
              x={splitDate} 
              stroke="#fbbf24" 
              strokeDasharray="4 4" 
              strokeWidth={2}
              label={{ 
                value: 'اليوم', 
                position: 'insideTopRight', 
                fill: '#fbbf24',
                fontSize: 14,
                fontFamily: 'Cairo',
                fontWeight: 'bold',
                dy: -10 
              }} 
            />
          )}

        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default StockChart;