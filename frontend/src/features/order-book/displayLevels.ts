import { getDecimalPlaces } from '../../shared/market/display';
import type { OrderBookLevel, RawOrderBookLevel } from '../../shared/market/orderBook';

export function buildDisplayLevels(
  rawLevels: RawOrderBookLevel[],
  side: 'asks' | 'bids',
  priceStep: number,
  visibleCount: number,
): OrderBookLevel[] {
  const groupedLevels = new Map<number, number>();

  rawLevels.forEach(({ price, quantity }) => {
    const groupedPrice =
      side === 'asks'
        ? Math.ceil(price / priceStep) * priceStep
        : Math.floor(price / priceStep) * priceStep;
    const normalizedPrice = Number(groupedPrice.toFixed(getDecimalPlaces(priceStep)));

    groupedLevels.set(normalizedPrice, (groupedLevels.get(normalizedPrice) ?? 0) + quantity);
  });

  const sortedLevels = [...groupedLevels.entries()]
    .map(([price, quantity]) => ({ price, quantity }))
    .sort((left, right) => (side === 'asks' ? left.price - right.price : right.price - left.price))
    .slice(0, visibleCount);

  let cumulativeQuantity = 0;
  let cumulativeQuote = 0;
  const cumulativeLevels = sortedLevels.map(({ price, quantity }) => {
    cumulativeQuantity += quantity;
    cumulativeQuote += price * quantity;

    return {
      price,
      quantity,
      cumulativeQuantity,
      cumulativeQuote,
      depthPercent: 0,
    };
  });
  const maximumDepth = cumulativeLevels.at(-1)?.cumulativeQuote ?? 1;
  const displayLevels = cumulativeLevels.map((level) => ({
    ...level,
    depthPercent: (level.cumulativeQuote / maximumDepth) * 100,
  }));

  return side === 'asks' ? displayLevels.reverse() : displayLevels;
}
