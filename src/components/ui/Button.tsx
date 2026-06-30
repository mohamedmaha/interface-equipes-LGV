import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

type Variante = 'primaire' | 'secondaire' | 'fantome' | 'danger';
type Taille = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  taille?: Taille;
  icone?: ReactNode;
  accent?: string;
}

const baseTaille: Record<Taille, string> = {
  sm: 'h-9 px-3 text-xs',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-sm',
};

const variantes: Record<Variante, string> = {
  primaire:
    'bg-elevated border border-line-md text-text-primaire hover:border-line-lg',
  secondaire:
    'bg-surface border border-line text-text-primaire hover:bg-elevated hover:border-line-md',
  fantome:
    'bg-transparent border border-transparent text-text-secondaire hover:bg-elevated hover:text-text-primaire',
  danger:
    'bg-statut-nc/10 border border-statut-nc/40 text-statut-nc hover:bg-statut-nc/20',
};

export function Button({
  variante = 'primaire',
  taille = 'md',
  icone,
  accent,
  className,
  children,
  style,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-input',
        'font-semibold transition-all duration-120',
        'disabled:opacity-40 disabled:pointer-events-none select-none',
        baseTaille[taille],
        variantes[variante],
        className
      )}
      style={accent ? { color: accent, borderColor: accent, ...style } : style}
      {...rest}
    >
      {icone}
      {children}
    </button>
  );
}
