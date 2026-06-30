import { nanoid } from 'nanoid';
import type { PhotoTerrain, Tache } from '@/types/domain';

/** Position GPS résolue (ou refus/indisponibilité). */
interface Position {
  lat: number | null;
  lng: number | null;
  preciseM: number | null;
}

/**
 * Récupère la position GPS de l'appareil. Ne rejette jamais : en cas de
 * refus, d'absence de capteur ou de délai dépassé, renvoie des valeurs
 * nulles afin que la photo reste enregistrable hors-ligne.
 */
function obtenirPosition(): Promise<Position> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve({ lat: null, lng: null, preciseM: null });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          preciseM: p.coords.accuracy ?? null,
        }),
      () => resolve({ lat: null, lng: null, preciseM: null }),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
    );
  });
}

/**
 * Compresse une image (JPEG) en limitant sa plus grande dimension, pour
 * tenir dans IndexedDB et rester transférable sur réseau faible.
 */
function compresserImage(fichier: File, maxDim = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader();
    lecteur.onerror = () => reject(new Error('Lecture image impossible'));
    lecteur.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Image invalide'));
      img.onload = () => {
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas indisponible'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.src = lecteur.result as string;
    };
    lecteur.readAsDataURL(fichier);
  });
}

/**
 * Construit une PhotoTerrain géolocalisée à partir d'un fichier (capture
 * appareil photo). Compression + GPS en parallèle. Marquée non synchronisée
 * pour une future remontée vers un backend.
 */
export async function creerPhotoTerrain(
  fichier: File,
  tache: Tache
): Promise<PhotoTerrain> {
  const [dataUrl, pos] = await Promise.all([
    compresserImage(fichier),
    obtenirPosition(),
  ]);
  return {
    id: nanoid(),
    tacheId: tache.id,
    zone: tache.zone,
    dataUrl,
    lat: pos.lat,
    lng: pos.lng,
    preciseM: pos.preciseM,
    priseA: new Date().toISOString(),
    date: tache.date,
    synchronisee: false,
  };
}

/** Lien Google Maps pour une photo géolocalisée (vide si pas de GPS). */
export function lienCartePhoto(photo: PhotoTerrain): string | null {
  if (photo.lat == null || photo.lng == null) return null;
  return `https://www.google.com/maps?q=${photo.lat},${photo.lng}`;
}
