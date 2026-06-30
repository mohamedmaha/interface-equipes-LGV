// Modèle de domaine — LGV TopoCHANTIER

export type ZoneId = 'Z1' | 'Z2' | 'Z3';

export type TypeLot = 'OA' | 'ASS' | 'TER';

export type TypeNature =
  | 'IMP'
  | 'TN'
  | 'RADIER'
  | 'DALLE'
  | 'COFFRAGE'
  | 'FF'
  | 'LIT DE SABLE'
  | 'REMBLAI'
  | 'DEBLAI'
  | 'BETON';

export type StatutTache = 'en_attente' | 'achevee' | 'conforme' | 'nc';

export type SourceTache = 'pdf' | 'chef' | 'terrain';

export type Priorite = 'haute' | 'normale' | 'basse';

export interface Tache {
  id: string;
  zone: ZoneId;
  lot: TypeLot;
  ouvrage: string;
  nature: TypeNature;
  pkDepart: string;
  pkFin: string;
  pa: boolean;
  pc: boolean;
  description: string;
  priorite: Priorite;
  statut: StatutTache;
  note: string;
  source: SourceTache;
  ajoutePar?: string;
  date: string; // ISO "YYYY-MM-DD"
  statutAt?: string; // HH:MM
  creeAt: string; // ISO timestamp
}

export interface Equipe {
  id: string;
  nom: string;
  zone: ZoneId;
  membres: string[];
  instrument: string;
  telegramChatId?: string;
}

export interface Zone {
  id: ZoneId;
  nom: string;
  couleur: string;
  equipes: Equipe[];
}

export type TypeEvenement =
  | 'mise_a_jour_statut'
  | 'tache_ajoutee'
  | 'reserve'
  | 'import_pdf'
  | 'ajout_manuel';

export interface EvenementFeed {
  id: string;
  type: TypeEvenement;
  message: string;
  zone: ZoneId;
  tacheId?: string;
  horodatage: string; // ISO timestamp
  estAjoutTerrain: boolean;
  note?: string;
}

export interface InfoProgramme {
  date: string;
  marche: string;
  importeA: string;
  nombreTaches: number;
}

export interface DeclencheursTelegram {
  surTacheAjoutee: boolean;
  surMiseAJourStatut: boolean;
  surReception: boolean;
  surRapportJournalier: boolean;
}

export interface ConfigTelegram {
  tokenBot: string;
  chatIds: Record<string, string>; // equipeId → chatId
  declencheurs: DeclencheursTelegram;
}

export interface StatsZone {
  zone: ZoneId;
  total: number;
  conformes: number;
  nc: number;
  achevees: number;
  enAttente: number;
  terrain: number;
  avancement: number; // 0..100
}

export interface StatistiquesJournalieres {
  date: string;
  total: number;
  faites: number;
  conformes: number;
  nc: number;
  achevees: number;
  enAttente: number;
  ajoutsTerrain: number;
  tauxRealisation: number; // %
  tauxConformite: number; // %
  parZone: StatsZone[];
}

export type ModeApp = 'terrain' | 'chef';

/**
 * Archive immuable d'une journée clôturée (Objectif 3).
 * Snapshot complet conservé indéfiniment ; ne doit jamais être modifié
 * après clôture.
 */
export interface ArchiveJournee {
  date: string; // jour clôturé "YYYY-MM-DD" (clé du store)
  marche: string;
  clotureA: string; // ISO timestamp de la clôture
  taches: Tache[]; // snapshot prévu + réalisé (statut/note inclus)
  equipes: Equipe[]; // snapshot des équipes du jour
  commentaires: Array<{
    zone: ZoneId;
    ouvrage: string;
    note: string;
  }>;
  stats: StatistiquesJournalieres;
  // Trace complète des saisies (réutilise EntreeHistorique du store).
  historique: unknown[];
}

/** État du cycle journalier (Objectif 4). */
export interface CycleJournalier {
  dateProgramme: string; // jour de travail courant
  derniereCloture: string | null; // dernier jour clôturé
  ouvertA: string; // ISO timestamp d'ouverture de session
}

/**
 * Photo terrain géolocalisée, attachée à une tâche.
 * Stockée localement (data URL) pour fonctionner hors-ligne ; le champ
 * `synchronisee` prépare une future synchronisation vers un backend
 * (Supabase Storage) sans modifier le modèle.
 */
export interface PhotoTerrain {
  id: string;
  tacheId: string;
  zone: ZoneId;
  dataUrl: string; // image compressée encodée (JPEG base64)
  lat: number | null; // latitude GPS (null si refus/indispo)
  lng: number | null; // longitude GPS
  preciseM: number | null; // précision en mètres
  priseA: string; // ISO timestamp
  date: string; // jour du programme "YYYY-MM-DD"
  synchronisee: boolean; // false tant que non envoyée au backend
}
