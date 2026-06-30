import type { ReactNode } from 'react';
import { Card } from '@/components/ui';

interface MetricCardProps {
  label: string;
  valeur: ReactNode;
  suffixe?: string;
  couleur?: string;
  sousTexte?: string;
}

export function MetricCard({
  label,
  valeur,
  suffixe,
  couleur = '#F1F5F9',
  sousTexte,
}: MetricCardProps) {
  return (
    <Card className="p-4">
      <div className="label-chip text-text-secondaire">{label}</div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span
          className="text-2xl font-bold tracking-[-0.02em]"
          style={{ color: couleur }}
        >
          {valeur}
        </span>
        {suffixe && (
          <span className="text-sm text-text-secondaire">{suffixe}</span>
        )}
      </div>
      {sousTexte && (
        <div className="mt-0.5 text-xs text-text-secondaire">{sousTexte}</div>
      )}
    </Card>
  );
}
