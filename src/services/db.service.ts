import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  ArchiveJournee,
  ConfigTelegram,
  EvenementFeed,
  InfoProgramme,
  PhotoTerrain,
  Tache,
  Zone,
} from '@/types/domain';

interface TopoDB extends DBSchema {
  taches: {
    key: string;
    value: Tache;
    indexes: { 'par-date': string; 'par-zone': string };
  };
  feed: {
    key: string;
    value: EvenementFeed;
  };
  zones: {
    key: string;
    value: Zone;
  };
  kv: {
    key: string;
    value: unknown;
  };
  // Archives immuables des journées clôturées (clé = date).
  archives: {
    key: string;
    value: ArchiveJournee;
  };
  // Photos terrain géolocalisées (clé = id, index par tâche).
  photos: {
    key: string;
    value: PhotoTerrain;
    indexes: { 'par-tache': string; 'par-date': string };
  };
}

const DB_NOM = 'topochantier';
const DB_VERSION = 3;

let dbPromise: Promise<IDBPDatabase<TopoDB>> | null = null;

function getDB(): Promise<IDBPDatabase<TopoDB>> {
  if (!dbPromise) {
    dbPromise = openDB<TopoDB>(DB_NOM, DB_VERSION, {
      upgrade(db, oldVersion) {
        // v1 : schéma initial.
        if (oldVersion < 1) {
          const taches = db.createObjectStore('taches', { keyPath: 'id' });
          taches.createIndex('par-date', 'date');
          taches.createIndex('par-zone', 'zone');
          db.createObjectStore('feed', { keyPath: 'id' });
          db.createObjectStore('zones', { keyPath: 'id' });
          db.createObjectStore('kv');
        }
        // v2 : archives des journées clôturées (migration additive).
        if (!db.objectStoreNames.contains('archives')) {
          db.createObjectStore('archives', { keyPath: 'date' });
        }
        // v3 : photos terrain géolocalisées (migration additive).
        if (!db.objectStoreNames.contains('photos')) {
          const photos = db.createObjectStore('photos', { keyPath: 'id' });
          photos.createIndex('par-tache', 'tacheId');
          photos.createIndex('par-date', 'date');
        }
      },
    });
  }
  return dbPromise;
}

// ---- Tâches ----

export async function dbChargerTaches(): Promise<Tache[]> {
  return (await getDB()).getAll('taches');
}

export async function dbSauverTaches(taches: Tache[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('taches', 'readwrite');
  await Promise.all(taches.map((t) => tx.store.put(t)));
  await tx.done;
}

export async function dbRemplacerTaches(taches: Tache[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('taches', 'readwrite');
  await tx.store.clear();
  await Promise.all(taches.map((t) => tx.store.put(t)));
  await tx.done;
}

export async function dbSupprimerTache(id: string): Promise<void> {
  await (await getDB()).delete('taches', id);
}

// ---- Feed ----

export async function dbChargerFeed(): Promise<EvenementFeed[]> {
  return (await getDB()).getAll('feed');
}

export async function dbAjouterFeed(evt: EvenementFeed): Promise<void> {
  await (await getDB()).put('feed', evt);
}

export async function dbRemplacerFeed(events: EvenementFeed[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('feed', 'readwrite');
  await tx.store.clear();
  await Promise.all(events.map((e) => tx.store.put(e)));
  await tx.done;
}

// ---- Zones ----

export async function dbChargerZones(): Promise<Zone[]> {
  return (await getDB()).getAll('zones');
}

export async function dbSauverZones(zones: Zone[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('zones', 'readwrite');
  await Promise.all(zones.map((z) => tx.store.put(z)));
  await tx.done;
}

// ---- KV (config, infoProgramme) ----

export async function dbGet<T>(cle: string): Promise<T | undefined> {
  return (await getDB()).get('kv', cle) as Promise<T | undefined>;
}

export async function dbSet(cle: string, valeur: unknown): Promise<void> {
  await (await getDB()).put('kv', valeur, cle);
}

export const CLE_CONFIG_TELEGRAM = 'config_telegram';
export const CLE_INFO_PROGRAMME = 'info_programme';
export const CLE_CYCLE = 'cycle_journalier';
export const CLE_ADMIN_PIN = 'admin_pin';

// ---- Archives (journées clôturées, immuables) ----

export async function dbChargerArchives(): Promise<ArchiveJournee[]> {
  return (await getDB()).getAll('archives');
}

export async function dbChargerArchive(
  date: string
): Promise<ArchiveJournee | undefined> {
  return (await getDB()).get('archives', date);
}

/**
 * Enregistre une archive de journée. Refuse d'écraser une archive existante :
 * une journée clôturée ne doit jamais être modifiée.
 */
export async function dbSauverArchive(archive: ArchiveJournee): Promise<void> {
  const db = await getDB();
  const existante = await db.get('archives', archive.date);
  if (existante) {
    throw new Error(`Journée ${archive.date} déjà clôturée (archive immuable).`);
  }
  await db.add('archives', archive);
}

export async function dbChargerConfigTelegram(): Promise<
  ConfigTelegram | undefined
> {
  return dbGet<ConfigTelegram>(CLE_CONFIG_TELEGRAM);
}

export async function dbChargerInfoProgramme(): Promise<
  InfoProgramme | undefined
> {
  return dbGet<InfoProgramme>(CLE_INFO_PROGRAMME);
}

// ---- Photos terrain géolocalisées ----

export async function dbAjouterPhoto(photo: PhotoTerrain): Promise<void> {
  await (await getDB()).put('photos', photo);
}

export async function dbPhotosParTache(
  tacheId: string
): Promise<PhotoTerrain[]> {
  return (await getDB()).getAllFromIndex('photos', 'par-tache', tacheId);
}

export async function dbPhotosParDate(date: string): Promise<PhotoTerrain[]> {
  return (await getDB()).getAllFromIndex('photos', 'par-date', date);
}

export async function dbSupprimerPhoto(id: string): Promise<void> {
  await (await getDB()).delete('photos', id);
}

export async function dbViderTout(): Promise<void> {
  const db = await getDB();
  await Promise.all([db.clear('taches'), db.clear('feed'), db.clear('kv')]);
}
