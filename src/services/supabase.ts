import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Client Supabase optionnel. L'application reste 100 % fonctionnelle en local
 * (IndexedDB) tant que les variables d'environnement ne sont pas renseignées.
 * Aucun appel réseau n'est effectué si Supabase n'est pas configuré.
 */

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Indique si la synchronisation backend est disponible. */
export function supabaseConfigure(): boolean {
  return Boolean(URL && ANON);
}

let client: SupabaseClient | null = null;

/** Renvoie le client Supabase, ou null si non configuré. */
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigure()) return null;
  if (!client) {
    client = createClient(URL as string, ANON as string, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  }
  return client;
}

// ---- Noms des tables (alignés sur DEPLOIEMENT.md) ----
export const TABLE_PROFILS = 'profils';
export const TABLE_TACHES = 'taches';
export const TABLE_PHOTOS = 'photos';
export const TABLE_ARCHIVES = 'archives';
export const BUCKET_PHOTOS = 'photos';
