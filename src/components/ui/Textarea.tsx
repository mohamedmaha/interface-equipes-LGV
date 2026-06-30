import type { TextareaHTMLAttributes } from 'react';
import { cn } from './cn';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  requis?: boolean;
}

export function Textarea({ label, requis, className, ...rest }: TextareaProps) {
  return (
    <label className="flex flex-col gap-1.5">
      {label && (
        <span className="label-chip text-text-secondaire">
          {label}
          {requis && <span className="text-statut-nc"> *</span>}
        </span>
      )}
      <textarea
        className={cn(
          'min-h-[80px] rounded-input bg-elevated border border-line px-3 py-2',
          'text-sm text-text-primaire placeholder:text-text-muet resize-y',
          'focus:border-line-lg focus:outline-none transition-colors duration-120',
          className
        )}
        {...rest}
      />
    </label>
  );
}
