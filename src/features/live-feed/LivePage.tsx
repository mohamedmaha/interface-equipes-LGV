import { useState } from 'react';
import type { ZoneId } from '@/types/domain';
import { useFeedStore } from '@/store/feed.store';
import { useDailyStats } from '@/hooks/useDailyStats';
import { FeedItem } from '@/components/domain/FeedItem';
import { MetricCard } from '@/components/domain/MetricCard';
import { COULEUR_ZONE, NOM_ZONE, ZONE_IDS } from '@/types/constants';
import { cn } from '@/components/ui';

type Filtre = 'GLOBAL' | ZoneId;

export function LivePage() {
  const [filtre, setFiltre] = useState<Filtre>('GLOBAL');
  const evenements = useFeedStore((s) => s.evenements);
  const stats = useDailyStats();

  const visibles =
    filtre === 'GLOBAL'
      ? evenements
      : evenements.filter((e) => e.zone === filtre);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <MetricCard
          label="Avancement global"
          valeur={stats.tauxRealisation}
          suffixe="%"
          couleur="#60A5FA"
          sousTexte={`${stats.faites}/${stats.total} interventions`}
        />
        <MetricCard
          label="Réserves actives"
          valeur={stats.nc}
          couleur="#EF4444"
          sousTexte="Non-conformités"
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <MetricCard
          label="Conformes"
          valeur={stats.conformes}
          couleur="#22C55E"
        />
        <MetricCard label="Non-conformes" valeur={stats.nc} couleur="#EF4444" />
        <MetricCard
          label="Ajouts terrain"
          valeur={stats.ajoutsTerrain}
          couleur="#FACC15"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {(['GLOBAL', ...ZONE_IDS] as Filtre[]).map((f) => {
          const actif = filtre === f;
          const couleur = f === 'GLOBAL' ? '#60A5FA' : COULEUR_ZONE[f];
          return (
            <button
              key={f}
              onClick={() => setFiltre(f)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-120',
                !actif && 'border-line text-text-secondaire hover:border-line-md'
              )}
              style={
                actif
                  ? {
                      backgroundColor: `${couleur}1A`,
                      borderColor: couleur,
                      color: couleur,
                    }
                  : undefined
              }
            >
              {f === 'GLOBAL' ? 'GLOBAL' : NOM_ZONE[f]}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2">
        {visibles.length === 0 ? (
          <div className="rounded-card border border-dashed border-line-md py-12 text-center text-sm text-text-secondaire">
            Aucune activité pour le moment.
          </div>
        ) : (
          visibles.map((e) => <FeedItem key={e.id} evt={e} />)
        )}
      </div>
    </div>
  );
}
