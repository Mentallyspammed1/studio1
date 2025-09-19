# **App Name**: GeminiTrade

## Core Features:

- API Key Management: Securely store encrypted Bybit and Gemini API keys using browser's local storage.
- Real-Time Market Data: Connect to Bybit's WebSocket to fetch live order book and kline data.
- Technical Indicator Calculation: Calculate and display real-time technical indicators (RSI, MACD, Bollinger Bands).
- AI-Powered Market Analysis: Leverage Google Gemini to analyze market conditions and generate trading signals, factoring in chosen analysis mode.
- Trading Signal Generation: Utilize AI analysis and reasoning about technical indicators and orderbook tool data to generate BUY, SELL, or HOLD trading signals.
- Automated Trade Execution: Enable one-click execution of AI-generated trade signals with configurable parameters (position size, TP/SL, leverage).
- Risk Management: Display key risk metrics like VaR and Kelly Criterion. Adjust AI quantity based on confidence, account equity, and configured settings.

## Style Guidelines:

- Background: Dark charcoal (#121829) provides a modern, sophisticated feel.
- Primary: Electric indigo (#6F42C1) offers a vibrant focal point.
- Accent: Lime green (#32CD32) for CTAs and important alerts.
- Use 'Inter' for UI text to ensure legibility and a modern, neutral aesthetic.
- Use 'Source Code Pro' for code snippets and displayed technical data.
- Minimalist and modern icons with a thin stroke, color-coded for quick interpretation (e.g., green for buy, red for sell).
- Card-based layout with a clear separation of concerns, using a 12-column grid for responsiveness.
- Subtle transitions and animations for UI updates (e.g., loading spinners, status changes) to enhance user feedback without being distracting.