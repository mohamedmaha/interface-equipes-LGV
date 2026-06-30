import { useParams } from 'react-router-dom';
import type { StatutTache, ZoneId } from '@/types/domain';
import { useZoneTasks } from '@/hooks/useZoneTasks';
import { useTasksStore } from '@/store/tasks.store';
import { useNotificationAuto } from '@/hooks/useTelegramNotify';
import { TaskCard } from '@/components/domain/TaskCard';
import { MetricCard } from '@/components/domain/MetricCard';
import { ProgressBar, useToast } from '@/components/ui';
import { COULEUR_ZONE } from '@/types/constants';

export function ZoneProgrammePage() {
  const { zoneId } = useParams<{ zoneId: ZoneId }>();
  const zone = (zoneId ?? 'Z1') as ZoneId;
  const taches = useZoneTasks(zone);
  const mettreAJourStatut = useTasksStore((s) => s.mettreAJourStatut);
  const sauvegarderNote = useTasksStore((s) => s.sauvegarderNote);
  const { notifierMiseAJourStatut, notifierReserve } = useNotificationAuto();
  const afficher = useToast((s) => s.afficher);
  const couleur = COULEUR_ZONE[zone];

  const total = taches.length;
  const conformes = taches.filter((t) => t.statut === 'conforme').length;
  const nc = taches.filter((t) => t.statut === 'nc').length;
  const faites = taches.filter((t) => t.statut !== 'en_attente').length;
  const avancement = total ? Math.round((faites / total) * 100) : 0;

  const onStatut = (id: string, statut: StatutTache) => {
    const maj = mettreAJourStatut(id, statut);
    if (maj) {
      notifierMiseAJourStatut(maj, statut);
      const libelle =
        statut === 'conforme'
          ? 'Conforme'
          : statut === 'achevee'
            ? 'Achevée'
            : 'Non-conforme';
      afficher(`${maj.ouvrage} → ${libelle}`, statut === 'nc' ? 'erreur' : 'succes');
    }
  };

  const onNote = (id: string, note: string) => {
    const maj = sauvegarderNote(id, note);
    if (maj) {
      notifierReserve(maj);
      afficher('Réserve transmise au chef', 'info');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-3">
        <MetricCard label="Total" valeur={total} couleur={couleur} />
        <MetricCard label="Conformes" valeur={conformes} couleur="#22C55E" />
        <MetricCard label="Non-conformes" valeur={nc} couleur="#EF4444" />
      </div>

      <ProgressBar valeur={avancement} couleur={couleur} />

      <div className="flex flex-col gap-3">
        {taches.length === 0 ? (
          <div className="rounded-card border border-dashed border-line-md py-12 text-center text-sm text-text-secondaire">
            Aucune tâche pour cette zone aujourd'hui.
          </div>
        ) : (
          taches.map((t) => (
            <TaskCard
              key={t.id}
              tache={t}
              onStatut={(s) => onStatut(t.id, s)}
              onNote={(n) => onNote(t.id, n)}
            />
          ))
        )}
      </div>
    </div>
  );
}
