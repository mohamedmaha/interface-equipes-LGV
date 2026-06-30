import type { HTMLAttributes } from 'react';
import { cn } from './cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  accentGauche?: string; // bande gauche 3px
}

export function Card({ accentGauche, className, style, ...rest }: CardProps) {
  return (
    <div
      className={cn('rounded-card bg-surface border border-line', className)}
      style={
        accentGauche
          ? { borderLeft: `3px solid ${accentGauche}`, ...style }
          : style
      }
      {...rest}
    />
  );
}
