import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type {
  ArchiveJournee,
  CycleJournalier,
  InfoProgramme,
  StatistiquesJournalieres,
  StatsZone,
  StatutTache,
  Tache,
  ZoneId,
} from '@/types/domain';
import type { TacheParsee } from '@/services/pdf.parser';
import { MARCHE_DEFAUT, ORDRE_LOT, ZONE_IDS } from '@/types/constants';
import {
  CLE_CYCLE,
  CLE_INFO_PROGRAMME,
  dbChargerArchives,
  dbChargerInfoProgramme,
  dbChargerTaches,
  dbGet,
  dbRemplacerFeed,
  dbRemplacerTaches,
  dbSauverArchive,
  dbSauverTaches,
  dbSet,
  dbSupprimerTache,
} from '@/services/db.service';
import { construireArchiveJournee } from '@/services/cloture.service';
import { useFeedStore } from './feed.store';
import { useZonesStore } from './zones.store';

/** Clé IndexedDB (store kv existant) pour l'historique des saisies. */
export const CLE_HISTORIQUE = 'historique_programme';

export type ChampHistorique =
  | 'creation'
  | 'statut'
  | 'note'
  | 'finalisation';

/** Entrée d'historique : trace non destructive d'une saisie/modification. */
export interface EntreeHistorique {
  id: string;
  tacheId: string;
  ouvrage: string;
  zone: ZoneId;
  champ: ChampHistorique;
  valeurPrecedente: string;
  valeurNouvelle: string;
  horodatage: string; // ISO timestamp
  utilisateur: string; // approximé (chef / terrain / équipe)
  date: string; // jour du programme "YYYY-MM-DD"
}

function heureCourante(): string {
  return new Date().toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function dateAujourdhui(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Renvoie le jour suivant (YYYY-MM-DD) d'une date donnée. */
function dateSuivante(date: string): string {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function statsVides(zone: ZoneId): StatsZone {
  return {
    zone,
    total: 0,
    conformes: 0,
    nc: 0,
    achevees: 0,
    enAttente: 0,
    terrain: 0,
    avancement: 0,
  };
}

interface StoreTaches {
  taches: Tache[];
  infoProgramme: InfoProgramme | null;
  historique: EntreeHistorique[];
  archives: ArchiveJournee[];
  cycle: CycleJournalier | null;
  hydrate: () => Promise<void>;

  importerDepuisPDF: (taches: TacheParsee[], info: InfoProgramme) => Tache[];
  ajouterTache: (
    tache: Omit<Tache, 'id' | 'creeAt' | 'date'> & { date?: string }
  ) => Tache;
  mettreAJourStatut: (id: string, statut: StatutTache) => Tache | undefined;
  sauvegarderNote: (id: string, note: string) => Tache | undefined;
  supprimerTache: (id: string) => void;
  remplacerTout: (taches: Tache[]) => void;
  vider: () => void;

  enregistrerHistorique: (
    entree: Omit<EntreeHistorique, 'id' | 'horodatage'>
  ) => void;
  marquerFinalisation: (date: string) => void;
  getHistoriqueParDate: (date: string) => EntreeHistorique[];

  // Clôture journalière + cycle (Objectifs 2, 3, 4).
  estCloturee: (date: string) => boolean;
  cloturerJournee: (date: string) => Promise<ArchiveJournee>;
  getArchive: (date: string) => ArchiveJournee | undefined;

  getParZone: (zone: ZoneId) => Tache[];
  getParDate: (date: string) => Tache[];
  getStatsJournalieres: (date: string) => StatistiquesJournalieres;
}

export const useTasksStore = create<StoreTaches>((set, get) => ({
  taches: [],
  infoProgramme: null,
  historique: [],
  archives: [],
  cycle: null,

  hydrate: async () => {
    const [taches, info, hist, archives, cycle] = await Promise.all([
      dbChargerTaches(),
      dbChargerInfoProgramme(),
      dbGet<EntreeHistorique[]>(CLE_HISTORIQUE),
      dbChargerArchives(),
      dbGet<CycleJournalier>(CLE_CYCLE),
    ]);
    set({
      taches,
      infoProgramme: info ?? null,
      historique: hist ?? [],
      archives: archives ?? [],
      cycle: cycle ?? null,
    });
  },

  importerDepuisPDF: (parsees, info) => {
    const date = info.date || dateAujourdhui();
    const nouvelles: Tache[] = parsees.map((p) => ({
      id: nanoid(),
      zone: p.zone,
      lot: (['OA', 'ASS', 'TER'].includes(p.lot)
        ? p.lot
        : 'OA') as Tache['lot'],
      ouvrage: p.ouvrage,
      nature: p.nature,
      pkDepart: p.pkDepart,
      pkFin: p.pkFin,
      pa: p.pa,
      pc: p.pc,
      description: p.description,
      priorite: 'normale',
      statut: 'en_attente',
      note: '',
      source: 'pdf',
      date,
      creeAt: new Date().toISOString(),
    }));

    set((s) => {
      const autres = s.taches.filter(
        (t) => !(t.source === 'pdf' && t.date === date)
      );
      const taches = [...autres, ...nouvelles];
      void dbRemplacerTaches(taches);
      void dbSet(CLE_INFO_PROGRAMME, info);
      return { taches, infoProgramme: info };
    });

    useFeedStore.getState().pousser({
      type: 'import_pdf',
      message: `Import PDF — ${nouvelles.length} interventions`,
      zone: 'Z1',
      estAjoutTerrain: false,
    });

    return nouvelles;
  },

  ajouterTache: (entree) => {
    const tache: Tache = {
      ...entree,
      date: entree.date ?? dateAujourdhui(),
      id: nanoid(),
      creeAt: new Date().toISOString(),
    };
    set((s) => {
      const taches = [...s.taches, tache];
      void dbSauverTaches([tache]);
      return { taches };
    });

    const terrain = tache.source === 'terrain';
    useFeedStore.getState().pousser({
      type: terrain ? 'ajout_manuel' : 'tache_ajoutee',
      message: `${terrain ? '⚡ Terrain' : 'Chef'} — ${tache.ouvrage} · ${
        tache.nature
      }`,
      zone: tache.zone,
      tacheId: tache.id,
      estAjoutTerrain: terrain,
    });

    get().enregistrerHistorique({
      tacheId: tache.id,
      ouvrage: tache.ouvrage,
      zone: tache.zone,
      champ: 'creation',
      valeurPrecedente: '',
      valeurNouvelle: `${tache.nature} · ${tache.pkDepart}${
        tache.pkFin ? ` → ${tache.pkFin}` : ''
      }`,
      utilisateur: terrain ? `terrain:${tache.zone}` : 'chef',
      date: tache.date,
    });

    return tache;
  },

  mettreAJourStatut: (id, statut) => {
    let maj: Tache | undefined;
    let statutPrecedent: StatutTache | undefined;
    set((s) => {
      const taches = s.taches.map((t) => {
        if (t.id !== id) return t;
        statutPrecedent = t.statut;
        maj = { ...t, statut, statutAt: heureCourante() };
        return maj;
      });
      if (maj) void dbSauverTaches([maj]);
      return { taches };
    });

    if (maj && statutPrecedent !== statut) {
      get().enregistrerHistorique({
        tacheId: maj.id,
        ouvrage: maj.ouvrage,
        zone: maj.zone,
        champ: 'statut',
        valeurPrecedente: statutPrecedent ?? '',
        valeurNouvelle: statut,
        utilisateur:
          maj.source === 'terrain' ? `terrain:${maj.zone}` : 'chef',
        date: maj.date,
      });
    }

    if (maj) {
      const labels: Record<StatutTache, string> = {
        en_attente: 'remise en cours',
        achevee: 'Achevée',
        conforme: 'Conforme ✅',
        nc: 'Non-Conforme ⚠',
      };
      useFeedStore.getState().pousser({
        type: statut === 'nc' ? 'reserve' : 'mise_a_jour_statut',
        message: `${maj.ouvrage} → ${labels[statut]}`,
        zone: maj.zone,
        tacheId: maj.id,
        estAjoutTerrain: maj.source === 'terrain',
        note: statut === 'nc' && maj.note ? maj.note : undefined,
      });
    }
    return maj;
  },

  sauvegarderNote: (id, note) => {
    let maj: Tache | undefined;
    let notePrecedente = '';
    set((s) => {
      const taches = s.taches.map((t) => {
        if (t.id !== id) return t;
        notePrecedente = t.note;
        maj = { ...t, note };
        return maj;
      });
      if (maj) void dbSauverTaches([maj]);
      return { taches };
    });
    if (maj && note !== notePrecedente) {
      get().enregistrerHistorique({
        tacheId: maj.id,
        ouvrage: maj.ouvrage,
        zone: maj.zone,
        champ: 'note',
        valeurPrecedente: notePrecedente,
        valeurNouvelle: note,
        utilisateur:
          maj.source === 'terrain' ? `terrain:${maj.zone}` : 'chef',
        date: maj.date,
      });
    }
    if (maj && note.trim()) {
      useFeedStore.getState().pousser({
        type: 'reserve',
        message: `Réserve transmise — ${maj.ouvrage}`,
        zone: maj.zone,
        tacheId: maj.id,
        estAjoutTerrain: maj.source === 'terrain',
        note,
      });
    }
    return maj;
  },

  supprimerTache: (id) => {
    set((s) => ({ taches: s.taches.filter((t) => t.id !== id) }));
    void dbSupprimerTache(id);
  },

  remplacerTout: (taches) => {
    set({ taches });
    void dbRemplacerTaches(taches);
  },

  vider: () => {
    set({ taches: [], infoProgramme: null, historique: [] });
    void dbRemplacerTaches([]);
    void dbSet(CLE_INFO_PROGRAMME, null);
    void dbSet(CLE_HISTORIQUE, []);
  },

  enregistrerHistorique: (entree) => {
    const complete: EntreeHistorique = {
      ...entree,
      id: nanoid(),
      horodatage: new Date().toISOString(),
    };
    set((s) => {
      const historique = [...s.historique, complete];
      void dbSet(CLE_HISTORIQUE, historique);
      return { historique };
    });
  },

  marquerFinalisation: (date) => {
    get().enregistrerHistorique({
      tacheId: '',
      ouvrage: '—',
      zone: 'Z1',
      champ: 'finalisation',
      valeurPrecedente: '',
      valeurNouvelle: `Programme finalisé (${date})`,
      utilisateur: 'chef',
      date,
    });
  },

  getHistoriqueParDate: (date) =>
    get().historique.filter((h) => h.date === date),

  estCloturee: (date) => get().archives.some((a) => a.date === date),

  getArchive: (date) => get().archives.find((a) => a.date === date),

  /**
   * Clôture une journée (Objectifs 2 & 3) :
   * 1. construit un snapshot immuable (prévu + réalisé + équipes + commentaires
   *    + stats + historique) ;
   * 2. l'archive (refuse d'écraser une journée déjà clôturée) ;
   * 3. réinitialise les données du jour (réalisations, statuts, commentaires,
   *    feed temporaire) pour préparer le jour N+1 ;
   * 4. met à jour le cycle journalier (dernière clôture, jour suivant).
   */
  cloturerJournee: async (date) => {
    if (get().estCloturee(date)) {
      throw new Error(`Journée ${date} déjà clôturée.`);
    }

    const etat = get();
    const tachesDuJour = etat.taches.filter((t) => t.date === date);
    const stats = etat.getStatsJournalieres(date);
    const historiqueJour = etat.getHistoriqueParDate(date);
    const equipes = useZonesStore.getState().toutesEquipes();

    const archive = construireArchiveJournee({
      date,
      marche: etat.infoProgramme?.marche ?? MARCHE_DEFAUT,
      taches: tachesDuJour,
      equipes,
      stats,
      historique: historiqueJour,
    });

    // Persistance immuable (lève si la journée est déjà archivée).
    await dbSauverArchive(archive);

    // Réinitialisation pour le jour N+1.
    const jourSuivant = dateSuivante(date);
    const tachesRestantes = etat.taches.filter((t) => t.date !== date);
    const historiqueRestant = etat.historique.filter((h) => h.date !== date);
    const cycle: CycleJournalier = {
      dateProgramme: jourSuivant,
      derniereCloture: date,
      ouvertA: new Date().toISOString(),
    };

    set((s) => ({
      archives: [...s.archives, archive],
      taches: tachesRestantes,
      historique: historiqueRestant,
      cycle,
    }));

    void dbRemplacerTaches(tachesRestantes);
    void dbSet(CLE_HISTORIQUE, historiqueRestant);
    void dbSet(CLE_CYCLE, cycle);
    void dbSet(CLE_INFO_PROGRAMME, null);
    void dbRemplacerFeed([]);
    useFeedStore.setState({ evenements: [] });

    return archive;
  },

  getParZone: (zone) => get().taches.filter((t) => t.zone === zone),

  getParDate: (date) => get().taches.filter((t) => t.date === date),

  getStatsJournalieres: (date) => {
    const duJour = get().taches.filter((t) => t.date === date);
    const parZone: StatsZone[] = ZONE_IDS.map((z) => {
      const tz = duJour.filter((t) => t.zone === z);
      const conformes = tz.filter((t) => t.statut === 'conforme').length;
      const nc = tz.filter((t) => t.statut === 'nc').length;
      const achevees = tz.filter((t) => t.statut === 'achevee').length;
      const enAttente = tz.filter((t) => t.statut === 'en_attente').length;
      const terrain = tz.filter((t) => t.source === 'terrain').length;
      const faites = conformes + nc + achevees;
      return {
        ...statsVides(z),
        total: tz.length,
        conformes,
        nc,
        achevees,
        enAttente,
        terrain,
        avancement: tz.length ? Math.round((faites / tz.length) * 100) : 0,
      };
    });

    const total = duJour.length;
    const conformes = duJour.filter((t) => t.statut === 'conforme').length;
    const nc = duJour.filter((t) => t.statut === 'nc').length;
    const achevees = duJour.filter((t) => t.statut === 'achevee').length;
    const enAttente = duJour.filter((t) => t.statut === 'en_attente').length;
    const ajoutsTerrain = duJour.filter((t) => t.source === 'terrain').length;
    const faites = conformes + nc + achevees;

    return {
      date,
      total,
      faites,
      conformes,
      nc,
      achevees,
      enAttente,
      ajoutsTerrain,
      tauxRealisation: total ? Math.round((faites / total) * 100) : 0,
      tauxConformite: faites ? Math.round((conformes / faites) * 100) : 0,
      parZone,
    };
  },
}));

/** Tri terrain : en attente d'abord, priorité haute, puis lot OA>ASS>TER. */
export function trierPourTerrain(taches: Tache[]): Tache[] {
  const rangPriorite = { haute: 0, normale: 1, basse: 2 };
  const rangStatut = (t: Tache) => (t.statut === 'en_attente' ? 0 : 1);
  return [...taches].sort((a, b) => {
    if (rangStatut(a) !== rangStatut(b)) return rangStatut(a) - rangStatut(b);
    if (rangPriorite[a.priorite] !== rangPriorite[b.priorite])
      return rangPriorite[a.priorite] - rangPriorite[b.priorite];
    return ORDRE_LOT[a.lot] - ORDRE_LOT[b.lot];
  });
}
