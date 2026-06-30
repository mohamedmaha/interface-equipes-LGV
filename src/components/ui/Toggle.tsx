import { cn } from './cn';

interface ToggleProps {
  actif: boolean;
  onChange: (v: boolean) => void;
  label?: string;
  accent?: string;
  'aria-label'?: string;
}

export function Toggle({
  actif,
  onChange,
  label,
  accent = '#3B82F6',
  ...rest
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={actif}
      aria-label={rest['aria-label'] ?? label}
      onClick={() => onChange(!actif)}
      className="inline-flex items-center gap-2.5 select-none"
    >
      <span
        className={cn(
          'relative h-6 w-10 rounded-full border transition-colors duration-120',
          actif ? 'border-transparent' : 'border-line-md bg-elevated'
        )}
        style={
          actif
            ? { backgroundColor: `${accent}33`, borderColor: accent }
            : undefined
        }
      >
        <span
          className="absolute top-0.5 h-4 w-4 rounded-full transition-transform duration-120"
          style={{
            left: 2,
            transform: actif ? 'translateX(16px)' : 'translateX(0)',
            backgroundColor: actif ? accent : '#64748B',
          }}
        />
      </span>
      {label && <span className="text-sm text-text-primaire">{label}</span>}
    </button>
  );
}
