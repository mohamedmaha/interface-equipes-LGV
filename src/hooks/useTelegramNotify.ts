import { useCallback } from 'react';
import type { StatutTache, Tache } from '@/types/domain';
import { useConfigStore } from '@/store/config.store';
import { useZonesStore } from '@/store/zones.store';
import { useTasksStore } from '@/store/tasks.store';
import {
  construireMessageMiseAJourStatut,
  construireMessageRapportJournalier,
  construireMessageReserve,
  construireMessageTacheAjoutee,
  envoyerMessageTelegram,
} from '@/services/telegram.service';

/** Notification auto — appelée après chaque mutation d'état pertinente. */
export function useNotificationAuto() {
  const telegram = useConfigStore((s) => s.telegram);
  const logNotif = useConfigStore((s) => s.logNotif);
  const getZone = useZonesStore((s) => s.getZone);

  const diffuser = useCallback(
    async (texte: string, apercu: string) => {
      const { tokenBot, chatIds } = telegram;
      const cibles = Object.values(chatIds).filter(Boolean);
      if (!tokenBot || cibles.length === 0) {
        logNotif({
          ok: false,
          cible: '—',
          apercu: `${apercu} (non configuré)`,
        });
        return;
      }
      const resultats = await Promise.all(
        cibles.map((id) => envoyerMessageTelegram(tokenBot, id, texte))
      );
      logNotif({
        ok: resultats.some(Boolean),
        cible: `${cibles.length} équipe(s)`,
        apercu,
      });
    },
    [telegram, logNotif]
  );

  const notifierTacheAjoutee = useCallback(
    (tache: Tache) => {
      if (!telegram.declencheurs.surTacheAjoutee) return;
      const zone = getZone(tache.zone);
      if (!zone) return;
      void diffuser(
        construireMessageTacheAjoutee(tache, zone),
        `Nouvelle tâche · ${tache.ouvrage}`
      );
    },
    [telegram.declencheurs.surTacheAjoutee, getZone, diffuser]
  );

  const notifierMiseAJourStatut = useCallback(
    (tache: Tache, statut: StatutTache) => {
      if (statut === 'nc') {
        if (!telegram.declencheurs.surReception) return;
        void diffuser(
          construireMessageReserve(tache),
          `Réserve NC · ${tache.ouvrage}`
        );
        return;
      }
      if (!telegram.declencheurs.surMiseAJourStatut) return;
      void diffuser(
        construireMessageMiseAJourStatut(tache, statut),
        `Statut ${statut} · ${tache.ouvrage}`
      );
    },
    [
      telegram.declencheurs.surMiseAJourStatut,
      telegram.declencheurs.surReception,
      diffuser,
    ]
  );

  const notifierReserve = useCallback(
    (tache: Tache) => {
      if (!telegram.declencheurs.surReception) return;
      void diffuser(
        construireMessageReserve(tache),
        `Réserve · ${tache.ouvrage}`
      );
    },
    [telegram.declencheurs.surReception, diffuser]
  );

  const envoyerRapportJournalier = useCallback(() => {
    const date = new Date().toISOString().slice(0, 10);
    const stats = useTasksStore.getState().getStatsJournalieres(date);
    void diffuser(
      construireMessageRapportJournalier(stats),
      `Rapport journalier ${date}`
    );
  }, [diffuser]);

  return {
    notifierTacheAjoutee,
    notifierMiseAJourStatut,
    notifierReserve,
    envoyerRapportJournalier,
  };
}
