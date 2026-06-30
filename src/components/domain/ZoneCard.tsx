import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { StatsZone, Tache, Zone } from '@/types/domain';
import { COULEUR_ZONE } from '@/types/constants';
import { Card, Chip, ProgressBar, cn } from '@/components/ui';

interface ZoneCardProps {
  zone: Zone;
  stats: StatsZone;
  reserves: Tache[];
}

function StatPill({
  label,
  valeur,
  couleur,
}: {
  label: string;
  valeur: number;
  couleur?: string;
}) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-lg font-bold" style={{ color: couleur }}>
        {valeur}
      </span>
      <span className="label-chip text-text-secondaire">{label}</span>
    </div>
  );
}

export function ZoneCard({ zone, stats, reserves }: ZoneCardProps) {
  const [ouvert, setOuvert] = useState(false);
  const couleur = COULEUR_ZONE[zone.id];
  const equipes = zone.equipes.map((e) => e.nom).join(', ');

  return (
    <Card accentGauche={couleur} className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Chip couleur={couleur} variante="plein">
              {zone.id}
            </Chip>
            <span className="font-bold text-text-primaire">{zone.nom}</span>
          </div>
          {equipes && (
            <div className="mt-1 text-xs text-text-secondaire">{equipes}</div>
          )}
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold" style={{ color: couleur }}>
            {stats.avancement}%
          </div>
          <div className="label-chip text-text-secondaire">
            {stats.total} tâches
          </div>
        </div>
      </div>

      <div className="mt-3">
        <ProgressBar valeur={stats.avancement} couleur={couleur} />
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2 rounded-input border border-line bg-elevated/40 py-2.5">
        <StatPill label="Conf." valeur={stats.conformes} couleur="#22C55E" />
        <StatPill label="NC" valeur={stats.nc} couleur="#EF4444" />
        <StatPill label="Terrain" valeur={stats.terrain} couleur="#FACC15" />
        <StatPill label="En cours" valeur={stats.enAttente} couleur="#64748B" />
      </div>

      {reserves.length > 0 && (
        <div className="mt-3">
          <button
            onClick={() => setOuvert((v) => !v)}
            className="flex w-full items-center justify-between rounded-input border border-statut-nc/30 bg-statut-nc/10 px-3 py-2 text-xs font-semibold text-statut-nc"
          >
            <span>RÉSERVES ({reserves.length})</span>
            <ChevronDown
              size={15}
              className={cn(
                'transition-transform duration-120',
                ouvert && 'rotate-180'
              )}
            />
          </button>
          {ouvert && (
            <div className="anim-slide mt-2 flex flex-col gap-1.5">
              {reserves.map((r) => (
                <div
                  key={r.id}
                  className="rounded-input border-l-[3px] border-statut-nc bg-surface px-3 py-2 text-xs"
                >
                  <span className="mono text-text-secondaire">{r.ouvrage}</span>
                  <span className="text-text-primaire"> — {r.note || '—'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
