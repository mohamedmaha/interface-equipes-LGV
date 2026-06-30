import type { PhotoTerrain, Tache } from '@/types/domain';
import type { ProfilUtilisateur } from '@/types/auth';
import {
  BUCKET_PHOTOS,
  getSupabase,
  supabaseConfigure,
  TABLE_PHOTOS,
  TABLE_TACHES,
} from './supabase';
import {
  dbChargerTaches,
  dbPhotosParDate,
  dbSauverTaches,
  dbAjouterPhoto,
} from './db.service';

/**
 * Couche de synchronisation IndexedDB ⇄ Supabase.
 *
 * Conçue pour l'offline-first : toute écriture reste d'abord locale
 * (IndexedDB) ; la synchronisation pousse les éléments en attente dès que le
 * réseau et le backend sont disponibles, puis tire les données de la zone.
 * Inactive (no-op) tant que Supabase n'est pas configuré.
 */

const aujourdhui = () => new Date().toISOString().slice(0, 10);

export interface ResultatSync {
  actif: boolean;
  tachesPoussees: number;
  tachesTirees: number;
  photosPoussees: number;
  erreurs: string[];
}

function ligneVersTache(r: Record<string, unknown>): Tache {
  return {
    id: String(r.id),
    zone: r.zone as Tache['zone'],
    lot: r.lot as Tache['lot'],
    ouvrage: String(r.ouvrage ?? ''),
    nature: r.nature as Tache['nature'],
    pkDepart: String(r.pk_depart ?? ''),
    pkFin: String(r.pk_fin ?? ''),
    pa: Boolean(r.pa),
    pc: Boolean(r.pc),
    description: String(r.description ?? ''),
    priorite: (r.priorite as Tache['priorite']) ?? 'normale',
    statut: (r.statut as Tache['statut']) ?? 'en_attente',
    note: String(r.note ?? ''),
    source: (r.source as Tache['source']) ?? 'pdf',
    date: String(r.date),
    statutAt: (r.statut_at as string) ?? undefined,
    creeAt: String(r.cree_at ?? new Date().toISOString()),
  };
}

function tacheVersLigne(t: Tache): Record<string, unknown> {
  return {
    id: t.id,
    zone: t.zone,
    lot: t.lot,
    ouvrage: t.ouvrage,
    nature: t.nature,
    pk_depart: t.pkDepart,
    pk_fin: t.pkFin,
    pa: t.pa,
    pc: t.pc,
    description: t.description,
    priorite: t.priorite,
    statut: t.statut,
    note: t.note,
    source: t.source,
    date: t.date,
    statut_at: t.statutAt ?? null,
    cree_at: t.creeAt,
  };
}

/** Convertit une data URL en Blob (pour l'upload Storage). */
function dataUrlVersBlob(dataUrl: string): Blob {
  const [entete, b64] = dataUrl.split(',');
  const mime = /:(.*?);/.exec(entete)?.[1] ?? 'image/jpeg';
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

/** Pousse les photos locales non synchronisées vers Supabase Storage. */
async function pousserPhotos(
  profil: ProfilUtilisateur | null,
  date: string
): Promise<number> {
  const sb = getSupabase();
  if (!sb) return 0;
  const photos = await dbPhotosParDate(date);
  const enAttente = photos.filter((p) => !p.synchronisee);
  let pousses = 0;

  for (const p of enAttente) {
    const chemin = `${p.date}/${p.tacheId}/${p.id}.jpg`;
    const { error: errUp } = await sb.storage
      .from(BUCKET_PHOTOS)
      .upload(chemin, dataUrlVersBlob(p.dataUrl), {
        contentType: 'image/jpeg',
        upsert: true,
      });
    if (errUp) continue;

    const url = sb.storage.from(BUCKET_PHOTOS).getPublicUrl(chemin)
      .data.publicUrl;
    const { error: errIns } = await sb.from(TABLE_PHOTOS).upsert({
      id: p.id,
      tache_id: p.tacheId,
      url,
      lat: p.lat,
      lng: p.lng,
      prise_a: p.priseA,
      par: profil?.id ?? null,
    });
    if (errIns) continue;

    const maj: PhotoTerrain = { ...p, synchronisee: true };
    await dbAjouterPhoto(maj);
    pousses++;
  }
  return pousses;
}

/**
 * Synchronise une journée : pousse les tâches locales, tire les tâches de la
 * zone autorisée, pousse les photos en attente. Ne lève jamais : les erreurs
 * sont collectées pour rester offline-friendly.
 */
export async function synchroniser(
  profil: ProfilUtilisateur | null,
  date = aujourdhui()
): Promise<ResultatSync> {
  const res: ResultatSync = {
    actif: false,
    tachesPoussees: 0,
    tachesTirees: 0,
    photosPoussees: 0,
    erreurs: [],
  };

  if (!supabaseConfigure() || !navigator.onLine) return res;
  const sb = getSupabase();
  if (!sb) return res;
  res.actif = true;

  try {
    // 1. Pousser les tâches locales du jour (upsert idempotent).
    const locales = (await dbChargerTaches()).filter((t) => t.date === date);
    if (locales.length > 0) {
      const { error } = await sb
        .from(TABLE_TACHES)
        .upsert(locales.map(tacheVersLigne));
      if (error) res.erreurs.push(`push taches: ${error.message}`);
      else res.tachesPoussees = locales.length;
    }

    // 2. Tirer les tâches du jour (RLS limite déjà à la zone autorisée).
    const { data, error: errPull } = await sb
      .from(TABLE_TACHES)
      .select('*')
      .eq('date', date);
    if (errPull) {
      res.erreurs.push(`pull taches: ${errPull.message}`);
    } else if (data) {
      const distantes = data.map((r) => ligneVersTache(r as Record<string, unknown>));
      if (distantes.length > 0) {
        await dbSauverTaches(distantes);
        res.tachesTirees = distantes.length;
      }
    }

    // 3. Pousser les photos géolocalisées en attente.
    res.photosPoussees = await pousserPhotos(profil, date);
  } catch (e) {
    res.erreurs.push((e as Error).message);
  }

  return res;
}

/**
 * Active la synchronisation automatique : au retour de connexion et
 * périodiquement. Renvoie une fonction de nettoyage. No-op si non configuré.
 */
export function demarrerSyncAuto(
  getProfil: () => ProfilUtilisateur | null,
  intervalleMs = 60000
): () => void {
  if (!supabaseConfigure()) return () => {};

  const lancer = () => void synchroniser(getProfil());
  const surReseau = () => lancer();
  window.addEventListener('online', surReseau);
  const timer = window.setInterval(lancer, intervalleMs);
  lancer(); // tentative immédiate

  return () => {
    window.removeEventListener('online', surReseau);
    window.clearInterval(timer);
  };
}
