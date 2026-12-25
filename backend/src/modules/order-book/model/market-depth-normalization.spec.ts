import { getOrderBookRoomKey, normalizeMarketDepth } from './market-depth-normalization';

it('maps depth levels without reordering and rejects an empty side', () => {
  const input = {
    symbol: ' ethusdt ',
    last_update_id: '42',
    bids: [
      ['12', '3'],
      ['11', '1'],
    ],
    asks: [['13', '0.5']],
  };
  expect(getOrderBookRoomKey(input.symbol)).toBe('order-book:ETHUSDT');
  expect(normalizeMarketDepth(input)).toEqual({
    symbol: 'ETHUSDT',
    lastUpdateId: 42,
    bids: [
      { price: 12, quantity: 3 },
      { price: 11, quantity: 1 },
    ],
    asks: [{ price: 13, quantity: 0.5 }],
  });
  expect(normalizeMarketDepth({ ...input, bids: [] })).toBeNull();
});
