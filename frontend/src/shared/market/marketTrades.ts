export type MarketTradeSide = 'buy' | 'sell';

export interface MarketTrade {
  id: number;
  price: number;
  quantity: number;
  quoteQuantity: number;
  timestamp: number;
  side: MarketTradeSide;
}
