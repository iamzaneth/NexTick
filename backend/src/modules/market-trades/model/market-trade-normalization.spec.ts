import { getMarketTradesRoomKey, normalizeMarketTrade } from './market-trade-normalization';

it('preserves trade identity, maker side and quote quantity for numeric strings', () => {
  const input = {
    symbol: ' btcusdt ',
    trade_id: '0',
    timestamp: '1700000000000',
    price: '12.5',
    quantity: '2',
    is_buyer_maker: true,
  };
  expect(getMarketTradesRoomKey(input.symbol)).toBe('market-trades:BTCUSDT');
  expect(normalizeMarketTrade(input)).toEqual({
    symbol: 'BTCUSDT',
    id: 0,
    timestamp: 1700000000000,
    price: 12.5,
    quantity: 2,
    quoteQuantity: 25,
    side: 'sell',
  });
  expect(normalizeMarketTrade({ ...input, quantity: 0 })).toBeNull();
});
