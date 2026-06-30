import { useMemo, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useTasksStore } from '@/store/tasks.store';

const aujourdhui = () => new Date().toISOString().slice(0, 10);

/**
 * Alerte d'ouverture (Objectif 4) : signale les journées passées non
 * clôturées (des tâches subsistent à une date antérieure à aujourd'hui sans
 * archive correspondante). Si tout est clôturé, rien ne s'affiche et le
 * programme du jour courant est prêt.
 */
export function AlerteCloture() {
  const taches = useTasksStore((s) => s.taches);
  const archives = useTasksStore((s) => s.archives);
  const [masquee, setMasquee] = useState(false);

  const datesNonCloturees = useMemo(() => {
    const today = aujourdhui();
    const archivees = new Set(archives.map((a) => a.date));
    const dates = new Set<string>();
    for (const t of taches) {
      if (t.date < today && !archivees.has(t.date)) dates.add(t.date);
    }
    return [...dates].sort();
  }, [taches, archives]);

  if (masquee || datesNonCloturees.length === 0) return null;

  return (
    <div
      role="alert"
      aria-live="polite"
      className="anim-slide mb-4 flex items-start gap-3 rounded-card border border-priorite-normale/40 bg-priorite-normale/10 p-3"
    >
      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-priorite-normale" />
      <div className="min-w-0 flex-1 text-sm text-text-primaire">
        <span className="font-semibold">Clôture en attente.</span>{' '}
        {datesNonCloturees.length === 1
          ? `La journée du ${datesNonCloturees[0]} n'a pas été clôturée.`
          : `${datesNonCloturees.length} journées antérieures ne sont pas clôturées (${datesNonCloturees.join(', ')}).`}{' '}
        <span className="text-text-secondaire">
          Clôturez-la depuis l'onglet Programme pour archiver et préparer le jour
          suivant.
        </span>
      </div>
      <button
        onClick={() => setMasquee(true)}
        aria-label="Masquer l'alerte"
        className="shrink-0 text-text-secondaire hover:text-text-primaire"
      >
        <X size={16} />
      </button>
    </div>
  );
}
