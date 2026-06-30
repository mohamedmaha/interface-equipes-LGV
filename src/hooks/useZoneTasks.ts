import { useMemo } from 'react';
import type { ZoneId } from '@/types/domain';
import { trierPourTerrain, useTasksStore } from '@/store/tasks.store';

const aujourdhui = () => new Date().toISOString().slice(0, 10);

/** Tâches d'une zone (jour courant), triées pour l'affichage terrain. */
export function useZoneTasks(zone: ZoneId, date = aujourdhui()) {
  const taches = useTasksStore((s) => s.taches);
  return useMemo(() => {
    const filtrees = taches.filter((t) => t.zone === zone && t.date === date);
    return trierPourTerrain(filtrees);
  }, [taches, zone, date]);
}
