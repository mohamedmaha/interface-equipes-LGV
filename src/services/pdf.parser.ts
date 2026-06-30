import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { TypeNature, ZoneId } from '@/types/domain';
import { MARCHE_DEFAUT, NATURES } from '@/types/constants';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

export interface TacheParsee {
  zone: ZoneId;
  lot: string;
  ouvrage: string;
  nature: TypeNature;
  pkDepart: string;
  pkFin: string;
  pa: boolean;
  pc: boolean;
  description: string;
}

export interface ResultatParsage {
  taches: TacheParsee[];
  date: string;
  marche: string;
  erreurs: string[];
  journal: string[];
}

interface ItemTexte {
  texte: string;
  x: number;
  y: number;
  largeur: number;
  rotation: number;
}

interface LigneTexte {
  y: number;
  items: ItemTexte[];
}

const TOLERANCE_Y = 3;

/** Extrait les items texte positionnés de la page 1. */
async function extraireItems(fichier: File): Promise<ItemTexte[]> {
  const buffer = await fichier.arrayBuffer();
  const doc = await pdfjsLib.getDocument({ data: buffer }).promise;
  const page = await doc.getPage(1);
  const contenu = await page.getTextContent();

  const items: ItemTexte[] = [];
  for (const it of contenu.items) {
    if (!('str' in it)) continue;
    const t = it.transform; // [a,b,c,d,e,f]
    const texte = it.str.trim();
    if (!texte) continue;
    const rotation = Math.abs(t[1]) > 0.01 || Math.abs(t[2]) > 0.01 ? 90 : 0;
    items.push({
      texte,
      x: t[4],
      y: t[5],
      largeur: it.width ?? 0,
      rotation,
    });
  }
  await doc.cleanup();
  return items;
}

/** Groupe les items par coordonnée Y (tolérance ±3px) → lignes triées haut→bas. */
function grouperEnLignes(items: ItemTexte[]): LigneTexte[] {
  const horizontaux = items.filter((i) => i.rotation === 0);
  const lignes: LigneTexte[] = [];

  for (const item of horizontaux) {
    const existante = lignes.find((l) => Math.abs(l.y - item.y) <= TOLERANCE_Y);
    if (existante) {
      existante.items.push(item);
      existante.y = (existante.y + item.y) / 2;
    } else {
      lignes.push({ y: item.y, items: [item] });
    }
  }

  lignes.sort((a, b) => b.y - a.y); // Y PDF croît vers le haut
  for (const l of lignes) l.items.sort((a, b) => a.x - b.x);
  return lignes;
}

interface ColonneMap {
  lot: number;
  ouvrage: number;
  nature: number;
  pkDepart: number;
  pkFin: number;
  pa: number;
  pc: number;
  description: number;
}

/** Détecte l'en-tête (LOT/OUVRAGE/NATURE) et mappe les X de colonnes. */
function detecterColonnes(
  lignes: LigneTexte[]
): { cols: ColonneMap; indexHeader: number } | null {
  for (let i = 0; i < lignes.length; i++) {
    const txt = lignes[i].items.map((it) => it.texte.toUpperCase()).join(' ');
    if (
      txt.includes('LOT') &&
      txt.includes('OUVRAGE') &&
      txt.includes('NATURE')
    ) {
      const trouve = (mots: string[]): number => {
        const it = lignes[i].items.find((x) =>
          mots.some((m) => x.texte.toUpperCase().includes(m))
        );
        return it ? it.x : -1;
      };
      const cols: ColonneMap = {
        lot: trouve(['LOT']),
        ouvrage: trouve(['OUVRAGE']),
        nature: trouve(['NATURE']),
        pkDepart: trouve(['PK DEP', 'DEPART', 'DÉBUT', 'DEBUT', 'PK D']),
        pkFin: trouve(['PK FIN', 'FIN']),
        pa: trouve(['PA']),
        pc: trouve(['PC']),
        description: trouve(['DESCRIPTION', 'RECEPTION', 'RÉCEPTION', 'OBSERV']),
      };
      return { cols, indexHeader: i };
    }
  }
  return null;
}

/** Détecte les marqueurs de zone (items rotatifs '1'/'2'/'3' à x < 60). */
function indexZonesParY(items: ItemTexte[]): { y: number; zone: ZoneId }[] {
  const marqueurs = items
    .filter((i) => i.rotation === 90 && i.x < 60)
    .filter((i) => ['1', '2', '3'].includes(i.texte.replace(/[^0-9]/g, '')))
    .map((i) => ({
      y: i.y,
      zone: `Z${i.texte.replace(/[^0-9]/g, '')}` as ZoneId,
    }));
  marqueurs.sort((a, b) => b.y - a.y);
  return marqueurs;
}

/** Récupère le texte d'une cellule autour d'un X de colonne. */
function celluleProche(
  ligne: LigneTexte,
  xCible: number,
  xSuivant: number
): string {
  const dans = ligne.items.filter(
    (it) => it.x >= xCible - 6 && it.x < xSuivant - 6
  );
  return dans
    .map((it) => it.texte)
    .join(' ')
    .trim();
}

function normaliserNature(brut: string): TypeNature {
  const up = brut.toUpperCase().trim();
  const exact = NATURES.find((n) => up.includes(n));
  if (exact) return exact;
  if (up.includes('SABLE')) return 'LIT DE SABLE';
  if (up.includes('DEBL') || up.includes('DÉBL')) return 'DEBLAI';
  if (up.includes('REMB')) return 'REMBLAI';
  return 'IMP';
}

function estCoche(valeur: string): boolean {
  const v = valeur.toUpperCase().replace(/\s/g, '');
  return v.includes('X') || v === '✓' || v === '✔';
}

function extrairePK(texte: string): string {
  const m = texte.match(/\d{1,3}\s*\+\s*\d{2,3}/);
  return m ? m[0].replace(/\s/g, '') : texte.trim();
}

/** Tente une extraction tabulaire structurée à partir des colonnes. */
function parserTabulaire(
  lignes: LigneTexte[],
  cols: ColonneMap,
  indexHeader: number,
  zonesY: { y: number; zone: ZoneId }[]
): TacheParsee[] {
  const taches: TacheParsee[] = [];
  const bornes = [
    cols.lot,
    cols.ouvrage,
    cols.nature,
    cols.pkDepart,
    cols.pkFin,
    cols.pa,
    cols.pc,
    cols.description,
  ].filter((x) => x >= 0);
  const suivant = (x: number): number => {
    const sup = bornes.filter((b) => b > x).sort((a, b) => a - b);
    return sup.length ? sup[0] : 9999;
  };

  const zonePourY = (y: number): ZoneId => {
    let courante: ZoneId = 'Z1';
    for (const m of zonesY) if (y <= m.y + TOLERANCE_Y) courante = m.zone;
    return courante;
  };

  for (let i = indexHeader + 1; i < lignes.length; i++) {
    const ligne = lignes[i];
    const lot = celluleProche(ligne, cols.lot, suivant(cols.lot)).toUpperCase();
    const ouvrage = celluleProche(ligne, cols.ouvrage, suivant(cols.ouvrage));
    const natureBrut = celluleProche(ligne, cols.nature, suivant(cols.nature));

    if (!ouvrage && !natureBrut) continue;
    if (!/[A-Z]/i.test(ouvrage + natureBrut)) continue;

    const lotNorm = ['OA', 'ASS', 'TER'].find((l) => lot.includes(l)) ?? 'OA';
    const pkD = extrairePK(
      celluleProche(ligne, cols.pkDepart, suivant(cols.pkDepart))
    );
    const pkF = extrairePK(
      celluleProche(ligne, cols.pkFin, suivant(cols.pkFin))
    );
    const pa =
      cols.pa >= 0 && estCoche(celluleProche(ligne, cols.pa, suivant(cols.pa)));
    const pc =
      cols.pc >= 0 && estCoche(celluleProche(ligne, cols.pc, suivant(cols.pc)));
    const description = celluleProche(
      ligne,
      cols.description,
      suivant(cols.description)
    );

    taches.push({
      zone: zonePourY(ligne.y),
      lot: lotNorm,
      ouvrage,
      nature: normaliserNature(natureBrut),
      pkDepart: pkD,
      pkFin: pkF,
      pa,
      pc,
      description,
    });
  }
  return taches;
}

/** Fallback heuristique : scan ligne par ligne sur le texte brut. */
function parserHeuristique(lignes: LigneTexte[]): TacheParsee[] {
  const taches: TacheParsee[] = [];
  let zoneCourante: ZoneId = 'Z1';

  for (const ligne of lignes) {
    const texte = ligne.items.map((i) => i.texte).join(' ');
    const up = texte.toUpperCase();

    const mz = up.match(/ZONE\s*([123])/);
    if (mz) zoneCourante = `Z${mz[1]}` as ZoneId;

    const lot = ['OA', 'ASS', 'TER'].find((l) =>
      new RegExp(`(^|\\s)${l}(\\s|$)`).test(up)
    );
    const aPK = /\d{1,3}\s*\+\s*\d{2,3}/.test(texte);
    const aNature = NATURES.some((n) => up.includes(n));
    if (!lot && !aPK && !aNature) continue;

    const pks = texte.match(/\d{1,3}\s*\+\s*\d{2,3}/g) ?? [];
    const ouvrageMatch = texte.match(
      /\b(PRA?\d+|VIADUC[^,;]*|OH\d+|DALOT\s*\d+)\b/i
    );
    taches.push({
      zone: zoneCourante,
      lot: lot ?? 'OA',
      ouvrage: ouvrageMatch?.[0].trim() || texte.slice(0, 24).trim(),
      nature: normaliserNature(texte),
      pkDepart: pks[0]?.replace(/\s/g, '') ?? '',
      pkFin: pks[1]?.replace(/\s/g, '') ?? '',
      pa: /\bPA\b/.test(up),
      pc: /\bPC\b/.test(up),
      description: texte,
    });
  }
  return taches;
}

function detecterDate(items: ItemTexte[]): string {
  for (const it of items) {
    const m = it.texte.match(/(\d{2})[/.-](\d{2})[/.-](\d{4})/);
    if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  }
  return new Date().toISOString().slice(0, 10);
}

/** Parse le « Plan de Contrôle Topographique Journalier » ONCF. */
export async function parserProgrammeJournalierPDF(
  fichier: File
): Promise<ResultatParsage> {
  const journal: string[] = [];
  const erreurs: string[] = [];
  journal.push(`Lecture du fichier « ${fichier.name} »…`);

  let items: ItemTexte[];
  try {
    items = await extraireItems(fichier);
  } catch (e) {
    return {
      taches: [],
      date: new Date().toISOString().slice(0, 10),
      marche: MARCHE_DEFAUT,
      erreurs: [`Échec lecture PDF : ${(e as Error).message}`],
      journal,
    };
  }

  journal.push(`${items.length} fragments de texte extraits.`);
  const lignes = grouperEnLignes(items);
  journal.push(`${lignes.length} lignes reconstituées (tolérance ±3px).`);

  const zonesY = indexZonesParY(items);
  journal.push(
    zonesY.length
      ? `Marqueurs de zone détectés : ${zonesY.map((z) => z.zone).join(', ')}.`
      : 'Aucun marqueur de zone rotatif — zone par défaut Z1.'
  );

  const header = detecterColonnes(lignes);
  let taches: TacheParsee[] = [];

  if (header) {
    journal.push(`En-tête détecté (ligne ${header.indexHeader + 1}).`);
    taches = parserTabulaire(lignes, header.cols, header.indexHeader, zonesY);
    journal.push(`Extraction tabulaire : ${taches.length} lignes.`);
  } else {
    journal.push('En-tête LOT/OUVRAGE/NATURE introuvable.');
  }

  if (taches.length < 3) {
    journal.push('Moins de 3 lignes — bascule en scan heuristique.');
    const heur = parserHeuristique(lignes);
    if (heur.length > taches.length) {
      taches = heur;
      journal.push(`Scan heuristique : ${taches.length} lignes.`);
    }
  }

  if (taches.length === 0)
    erreurs.push('Aucune intervention détectée dans ce PDF.');

  const date = detecterDate(items);
  journal.push(`Date du programme : ${date}.`);
  journal.push(`✓ ${taches.length} interventions prêtes à importer.`);

  return { taches, date, marche: MARCHE_DEFAUT, erreurs, journal };
}
