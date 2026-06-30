import type { SelectHTMLAttributes } from 'react';
import { cn } from './cn';

interface OptionSelect {
  valeur: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: OptionSelect[];
  requis?: boolean;
}

export function Select({
  label,
  options,
  requis,
  className,
  ...rest
}: SelectProps) {
  return (
    <label className="flex flex-col gap-1.5">
      {label && (
        <span className="label-chip text-text-secondaire">
          {label}
          {requis && <span className="text-statut-nc"> *</span>}
        </span>
      )}
      <select
        className={cn(
          'h-11 rounded-input bg-elevated border border-line px-3',
          'text-sm text-text-primaire',
          'focus:border-line-lg focus:outline-none transition-colors duration-120',
          className
        )}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.valeur} value={o.valeur} className="bg-overlay">
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
