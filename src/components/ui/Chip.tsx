import type { ReactNode } from 'react';
import { cn } from './cn';

interface ChipProps {
  children: ReactNode;
  couleur?: string;
  variante?: 'plein' | 'contour';
  className?: string;
}

/** Étiquette compacte uppercase (10px). Couleur optionnelle à 10% de fond. */
export function Chip({
  children,
  couleur,
  variante = 'contour',
  className,
}: ChipProps) {
  const style =
    couleur && variante === 'plein'
      ? {
          color: couleur,
          backgroundColor: `${couleur}1A`,
          borderColor: `${couleur}55`,
        }
      : couleur
        ? { color: couleur, borderColor: `${couleur}55` }
        : undefined;

  return (
    <span
      className={cn(
        'label-chip inline-flex items-center rounded-chip border px-2 py-0.5',
        'border-line text-text-secondaire whitespace-nowrap',
        className
      )}
      style={style}
    >
      {children}
    </span>
  );
}
