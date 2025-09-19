import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export function Header() {
  return (
    <header className="text-center mb-8">
      <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent mb-2">
        Advanced AI Trading Terminal
      </h1>
      <p className="text-muted-foreground">Powered by Bybit V5 API & Google Gemini AI</p>
      <Alert variant="destructive" className="mt-4 max-w-3xl mx-auto text-left bg-destructive/10 border-destructive/50">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Security Warning</AlertTitle>
        <AlertDescription>
          This is a demonstration for educational purposes. Storing API keys in the browser is NOT secure for real trading. Use with extreme caution and on a testnet only.
        </AlertDescription>
      </Alert>
    </header>
  );
}
