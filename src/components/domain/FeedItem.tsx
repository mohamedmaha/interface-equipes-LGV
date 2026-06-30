import type { EvenementFeed } from '@/types/domain';
import { COULEUR_ZONE, NOM_ZONE } from '@/types/constants';
import { cn } from '@/components/ui';

interface FeedItemProps {
  evt: EvenementFeed;
}

const COULEUR_POINT: Record<string, string> = {
  mise_a_jour_statut: '#60A5FA',
  reserve: '#EF4444',
  tache_ajoutee: '#3B82F6',
  import_pdf: '#F97316',
  ajout_manuel: '#FACC15',
};

function heure(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function FeedItem({ evt }: FeedItemProps) {
  const couleurPoint = evt.estAjoutTerrain
    ? '#FACC15'
    : (COULEUR_POINT[evt.type] ?? '#64748B');

  return (
    <div
      className={cn(
        'anim-fade flex gap-3 rounded-card border border-line bg-surface p-3',
        evt.estAjoutTerrain && 'border-l-[3px]'
      )}
      style={evt.estAjoutTerrain ? { borderLeftColor: '#FACC15' } : undefined}
    >
      <span
        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: couleurPoint }}
      />
      <div className="min-w-0 flex-1">
        <div className="text-sm text-text-primaire">{evt.message}</div>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-text-secondaire">
          <span className="mono">{heure(evt.horodatage)}</span>
          <span>·</span>
          <span style={{ color: COULEUR_ZONE[evt.zone] }}>
            {NOM_ZONE[evt.zone]}
          </span>
        </div>
        {evt.note && (
          <div className="mt-2 rounded-input border-l-[3px] border-statut-nc bg-statut-nc/10 px-2.5 py-1.5 text-xs text-text-primaire">
            RÉSERVE : {evt.note}
          </div>
        )}
      </div>
    </div>
  );
}
