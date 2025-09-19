import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface MetricCardProps {
  label: string;
  value: string | number;
  className?: string;
}

export function MetricCard({ label, value, className }: MetricCardProps) {
  return (
    <Card className={`text-center bg-gradient-to-br from-[hsl(var(--ring)/0.1)] to-[hsl(var(--primary)/0.1)] border-border/50 ${className}`}>
      <CardHeader className="p-2 pb-0">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-2 pt-1">
        <div className="text-lg lg:text-xl font-bold font-code">{value}</div>
      </CardContent>
    </Card>
  );
}
