import type { InputHTMLAttributes } from 'react';
import { cn } from './cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  mono?: boolean;
  requis?: boolean;
}

export function Input({
  label,
  mono,
  requis,
  className,
  id,
  ...rest
}: InputProps) {
  return (
    <label className="flex flex-col gap-1.5">
      {label && (
        <span className="label-chip text-text-secondaire">
          {label}
          {requis && <span className="text-statut-nc"> *</span>}
        </span>
      )}
      <input
        id={id}
        className={cn(
          'h-11 rounded-input bg-elevated border border-line px-3',
          'text-sm text-text-primaire placeholder:text-text-muet',
          'focus:border-line-lg focus:outline-none transition-colors duration-120',
          mono && 'mono text-[12px]',
          className
        )}
        {...rest}
      />
    </label>
  );
}
