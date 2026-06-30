import { useMemo } from 'react';
import type { StatistiquesJournalieres } from '@/types/domain';
import { useTasksStore } from '@/store/tasks.store';

const aujourdhui = () => new Date().toISOString().slice(0, 10);

/** Statistiques agrégées du jour (réactives aux mutations du store). */
export function useDailyStats(date = aujourdhui()): StatistiquesJournalieres {
  const taches = useTasksStore((s) => s.taches);
  const getStats = useTasksStore((s) => s.getStatsJournalieres);
  return useMemo(() => getStats(date), [taches, date, getStats]);
}
