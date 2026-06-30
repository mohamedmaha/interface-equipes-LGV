import type {
  Priorite,
  StatutTache,
  TypeLot,
  TypeNature,
  Zone,
  ZoneId,
} from './domain';

export const ZONE_IDS: ZoneId[] = ['Z1', 'Z2', 'Z3'];

export const COULEUR_ZONE: Record<ZoneId, string> = {
  Z1: '#F97316',
  Z2: '#3B82F6',
  Z3: '#10B981',
};

export const NOM_ZONE: Record<ZoneId, string> = {
  Z1: 'Zone 1',
  Z2: 'Zone 2',
  Z3: 'Zone 3',
};

export const ZONES_DEFAUT: Zone[] = ZONE_IDS.map((id) => ({
  id,
  nom: NOM_ZONE[id],
  couleur: COULEUR_ZONE[id],
  equipes: [],
}));

export const LOTS: TypeLot[] = ['OA', 'ASS', 'TER'];

export const NATURES: TypeNature[] = [
  'IMP',
  'TN',
  'RADIER',
  'DALLE',
  'COFFRAGE',
  'FF',
  'LIT DE SABLE',
  'REMBLAI',
  'DEBLAI',
  'BETON',
];

export const PRIORITES: Priorite[] = ['haute', 'normale', 'basse'];

export const LABEL_PRIORITE: Record<Priorite, string> = {
  haute: 'HAUTE',
  normale: 'NORMALE',
  basse: 'BASSE',
};

export const COULEUR_PRIORITE: Record<Priorite, string> = {
  haute: '#EF4444',
  normale: '#F59E0B',
  basse: '#22C55E',
};

export const LABEL_STATUT: Record<StatutTache, string> = {
  en_attente: 'EN COURS',
  achevee: 'ACHEVÉE',
  conforme: 'CONFORME',
  nc: 'NON CONF.',
};

export const COULEUR_STATUT: Record<StatutTache, string> = {
  en_attente: '#475569',
  achevee: '#60A5FA',
  conforme: '#22C55E',
  nc: '#EF4444',
};

export const ICONE_NATURE: Record<TypeNature, string> = {
  IMP: '🎯',
  TN: '📏',
  RADIER: '🏗',
  DALLE: '🟦',
  COFFRAGE: '🧱',
  FF: '⚙️',
  'LIT DE SABLE': '🏖',
  REMBLAI: '⛰',
  DEBLAI: '🕳',
  BETON: '🪨',
};

export const ORDRE_LOT: Record<TypeLot, number> = { OA: 0, ASS: 1, TER: 2 };

export const MARCHE_DEFAUT = 'LGV KENITRA / MARRAKECH — TOARC 2';
