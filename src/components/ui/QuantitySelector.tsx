import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface ControlledProps {
  value: number;
  onChange: (qty: number) => void;
  max?: number;
}

interface UncontrolledProps {
  value?: never;
  onChange?: never;
  max?: number;
}

type QuantitySelectorProps = ControlledProps | UncontrolledProps;

export default function QuantitySelector(props: QuantitySelectorProps) {
  const [internal, setInternal] = useState(1);
  const controlled = props.value !== undefined;
  const qty = controlled ? props.value : internal;
  const setQty = controlled ? props.onChange! : setInternal;
  const atMax = props.max !== undefined && qty >= props.max;

  return (
    <div>
      <p className="text-sm font-medium text-brand-navy mb-2">Quantity</p>
      <div className="inline-flex items-center border-2 border-gray-200 rounded-lg">
        <button
          onClick={() => setQty(Math.max(1, qty - 1))}
          className="w-11 h-11 flex items-center justify-center text-gray-500 hover:text-brand-navy active:bg-gray-50 transition-colors"
        >
          <Minus className="w-4 h-4" />
        </button>
        <span className="w-12 text-center text-sm font-semibold text-brand-navy">{qty}</span>
        <button
          onClick={() => {
            if (!atMax) setQty(qty + 1);
          }}
          disabled={atMax}
          className={`w-11 h-11 flex items-center justify-center transition-colors ${
            atMax
              ? 'text-gray-300 cursor-not-allowed'
              : 'text-gray-500 hover:text-brand-navy active:bg-gray-50'
          }`}
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
      {atMax && (
        <p className="text-xs text-amber-600 mt-1.5">
          Only {props.max} in stock
        </p>
      )}
    </div>
  );
}
