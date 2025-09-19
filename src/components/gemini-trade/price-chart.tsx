
// src/components/gemini-trade/price-chart.tsx
"use client";
import React, { useEffect, useRef, memo } from 'react';
import { createChart, ColorType, CrosshairMode, IChartApi, ISeriesApi, CandlestickData } from 'lightweight-charts';

interface PriceChartProps {
  data: (CandlestickData & { time: number })[];
}

const ChartComponent: React.FC<PriceChartProps> = ({ data }) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Adjust the height calculation here
    const parentHeight = chartContainerRef.current.parentElement?.clientHeight ?? 500;
    const controlsHeight = 50; // Approximate height of symbol/timeframe selectors
    const chartHeight = parentHeight - controlsHeight;


    chartRef.current = createChart(chartContainerRef.current, {
        width: chartContainerRef.current.clientWidth,
        height: chartHeight,
        layout: {
            background: { type: ColorType.Solid, color: 'transparent' },
            textColor: 'rgba(255, 255, 255, 0.9)',
        },
        grid: {
            vertLines: { color: 'rgba(197, 203, 206, 0.1)' },
            horzLines: { color: 'rgba(197, 203, 206, 0.1)' },
        },
        crosshair: {
            mode: CrosshairMode.Normal,
        },
        rightPriceScale: {
            borderColor: 'rgba(197, 203, 206, 0.3)',
        },
        timeScale: {
            borderColor: 'rgba(197, 203, 206, 0.3)',
            timeVisible: true,
            secondsVisible: false,
        },
    });

    seriesRef.current = chartRef.current.addCandlestickSeries({
      upColor: '#32CD32',
      downColor: '#FF6347',
      borderDownColor: '#FF6347',
      borderUpColor: '#32CD32',
      wickDownColor: '#FF6347',
      wickUpColor: '#32CD32',
    });

    const handleResize = () => {
        if (chartRef.current && chartContainerRef.current) {
            const parentHeight = chartContainerRef.current.parentElement?.clientHeight ?? 500;
            const newChartHeight = parentHeight - controlsHeight;
            chartRef.current.resize(chartContainerRef.current.clientWidth, newChartHeight);
        }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chartRef.current?.remove();
    };
  }, []);

  useEffect(() => {
    if (seriesRef.current) {
      seriesRef.current.setData(data);
       if (data.length > 0) {
        chartRef.current?.timeScale().scrollToPosition(data.length, false);
      }
    }
  }, [data]);

  return <div ref={chartContainerRef} className="w-full h-full" />;
};

export const PriceChart = memo(ChartComponent);

    