import { useState } from 'react';
import type { ItemVariation } from '../../services/catalog';

interface SimpleProps {
  variants: string[];
  label?: string;
  variations?: never;
  onSelect?: never;
}

interface RichProps {
  variations: ItemVariation[];
  label?: string;
  onSelect?: (variation: ItemVariation) => void;
  variants?: never;
}

type VariantSelectorProps = SimpleProps | RichProps;

function statusBadge(status: string) {
  if (status === 'OUT')
    return <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-red-600 bg-red-50 px-1.5 py-0.5 rounded">Out</span>;
  if (status === 'LOW')
    return <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">Low</span>;
  return null;
}

export default function VariantSelector(props: VariantSelectorProps) {
  const { label = 'Option' } = props;

  if ('variations' in props && props.variations) {
    return <RichVariantSelector variations={props.variations} label={label} onSelect={props.onSelect} />;
  }

  return <SimpleVariantSelector variants={(props as SimpleProps).variants} label={label} />;
}

function SimpleVariantSelector({ variants, label }: { variants: string[]; label: string }) {
  const [selected, setSelected] = useState(variants[0]);

  return (
    <div>
      <p className="text-sm font-medium text-brand-navy mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {variants.map((variant) => (
          <button
            key={variant}
            onClick={() => setSelected(variant)}
            className={`px-4 py-2.5 min-h-[44px] text-sm rounded-lg border-2 font-medium transition-colors ${
              selected === variant
                ? 'border-brand-red bg-brand-red/5 text-brand-red'
                : 'border-gray-200 text-brand-navy hover:border-gray-300 active:bg-gray-50'
            }`}
          >
            {variant}
          </button>
        ))}
      </div>
    </div>
  );
}

function RichVariantSelector({
  variations,
  label,
  onSelect,
}: {
  variations: ItemVariation[];
  label: string;
  onSelect?: (v: ItemVariation) => void;
}) {
  const [selectedId, setSelectedId] = useState(variations[0]?.variationId);

  const handleSelect = (v: ItemVariation) => {
    setSelectedId(v.variationId);
    onSelect?.(v);
  };

  return (
    <div>
      <p className="text-sm font-medium text-brand-navy mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {variations.map((v) => {
          const isOut = v.inventoryStatus === 'OUT';
          const isSelected = selectedId === v.variationId;

          return (
            <button
              key={v.variationId}
              onClick={() => handleSelect(v)}
              className={`px-4 py-2.5 min-h-[44px] text-sm rounded-lg border-2 font-medium transition-colors inline-flex items-center ${
                isSelected
                  ? isOut
                    ? 'border-red-300 bg-red-50/50 text-red-400'
                    : 'border-brand-red bg-brand-red/5 text-brand-red'
                  : isOut
                    ? 'border-gray-100 text-gray-400 hover:border-gray-200'
                    : 'border-gray-200 text-brand-navy hover:border-gray-300 active:bg-gray-50'
              }`}
            >
              {v.variationName}
              {statusBadge(v.inventoryStatus)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
