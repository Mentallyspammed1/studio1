import { MetricCard } from './metric-card';
import type { PerformanceMetrics } from '@/lib/definitions';

interface PerformanceMetricsProps {
  metrics: PerformanceMetrics;
}

export function PerformanceMetrics({ metrics }: PerformanceMetricsProps) {
  const formatCurrency = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatPercent = (value: number) => `${(value * 100).toFixed(2)}%`;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
      <MetricCard label="Total P&L" value={formatCurrency(metrics.totalPnL)} />
      <MetricCard label="Win Rate" value={formatPercent(metrics.winRate)} />
      <MetricCard label="Sharpe Ratio" value={metrics.sharpeRatio.toFixed(2)} />
      <MetricCard label="Max Drawdown" value={formatPercent(metrics.maxDrawdown)} />
      <MetricCard label="Active Trades" value={metrics.activeTrades} />
      <MetricCard label="Account Equity" value={formatCurrency(metrics.accountEquity)} />
    </div>
  );
}
