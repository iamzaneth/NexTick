export const SUPPORTED_SYMBOLS = parseEnvList(import.meta.env.VITE_TRADING_SYMBOLS, ['BTCUSDT']);
export const SUPPORTED_INTERVALS = parseEnvList(import.meta.env.VITE_CANDLE_INTERVALS, ['1m']);

function parseEnvList(value: string | undefined, fallback: string[]): string[] {
  const items = value
    ?.split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return items && items.length > 0 ? items : fallback;
}
