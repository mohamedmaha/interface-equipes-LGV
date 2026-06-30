import { useMemo } from 'react';
import type { ArchiveJournee, ZoneId } from '@/types/domain';
import { useTasksStore } from '@/store/tasks.store';
import { useZonesStore } from '@/store/zones.store';
import { NOM_ZONE } from '@/types/constants';

const aujourdhui = () => new Date().toISOString().slice(0, 10);

export interface RendementEquipe {
  zone: ZoneId;
  zoneNom: string;
  equipes: string; // noms des équipes de la zone
  total: number;
  realisees: number;
  bloquees: number; // NC = tâches en réserve/blocage
  rendement: number; // % réalisé sur programmé
}

export interface IndicateursDashboard {
  programmees: number;
  realisees: number;
  tauxAvancement: number; // %
  bloquees: number; // NC
  rendementParEquipe: RendementEquipe[];
  archives: ArchiveJournee[]; // journées clôturées, plus récentes d'abord
}

/**
 * Indicateurs du tableau de bord (Objectif 5). Lecture seule, réactif au
 * store. « Bloquées » = tâches Non-Conformes (réserves), seule notion de
 * blocage du modèle existant. Réutilisable par une future intégration N8N.
 */
export function useDashboard(date = aujourdhui()): IndicateursDashboard {
  const taches = useTasksStore((s) => s.taches);
  const archives = useTasksStore((s) => s.archives);
  const getStats = useTasksStore((s) => s.getStatsJournalieres);
  const zones = useZonesStore((s) => s.zones);

  return useMemo(() => {
    const stats = getStats(date);

    const rendementParEquipe: RendementEquipe[] = stats.parZone.map((z) => {
      const zoneObj = zones.find((zz) => zz.id === z.zone);
      const equipes =
        zoneObj && zoneObj.equipes.length > 0
          ? zoneObj.equipes.map((e) => e.nom).join(', ')
          : '—';
      const realisees = z.conformes + z.nc + z.achevees;
      return {
        zone: z.zone,
        zoneNom: NOM_ZONE[z.zone],
        equipes,
        total: z.total,
        realisees,
        bloquees: z.nc,
        rendement: z.total ? Math.round((realisees / z.total) * 100) : 0,
      };
    });

    return {
      programmees: stats.total,
      realisees: stats.faites,
      tauxAvancement: stats.tauxRealisation,
      bloquees: stats.nc,
      rendementParEquipe,
      archives: [...archives].sort((a, b) => b.date.localeCompare(a.date)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taches, archives, zones, date, getStats]);
}
