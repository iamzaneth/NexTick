import Dropdown from '../Dropdown';
import { formatIntervalLabel, splitTradingSymbol } from './display';
import { SUPPORTED_INTERVALS, SUPPORTED_SYMBOLS } from './markets';
import './marketPickers.css';

interface PickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

const symbols = SUPPORTED_SYMBOLS.map((value) => {
  const { baseAsset, quoteAsset } = splitTradingSymbol(value);
  return {
    value,
    label: baseAsset + '/' + quoteAsset,
    content: (
      <>
        <span className="asset-icon" data-asset={baseAsset} aria-hidden="true">
          {baseAsset === 'BTC' ? '₿' : baseAsset === 'ETH' ? 'Ξ' : baseAsset[0]}
        </span>
        <span>
          {baseAsset}
          <span className="quote">/{quoteAsset}</span>
        </span>
      </>
    ),
  };
});

const intervals = SUPPORTED_INTERVALS.map((value) => {
  const label = formatIntervalLabel(value);
  return {
    value,
    label,
    content: (
      <>
        <span className="interval-code">{value}</span>
        {label !== value && <span>{label}</span>}
      </>
    ),
  };
});

export function SymbolPicker(props: PickerProps) {
  return (
    <Dropdown
      {...props}
      options={symbols}
      menuClassName="symbol-options"
      listLabel="Trading pairs"
    />
  );
}

export function IntervalPicker(props: PickerProps) {
  return (
    <Dropdown
      {...props}
      options={intervals}
      title="All intervals"
      trigger={<span>{props.value}</span>}
      menuClassName="interval-options"
    />
  );
}
