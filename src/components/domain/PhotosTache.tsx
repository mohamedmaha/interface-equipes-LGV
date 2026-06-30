import { useEffect, useRef, useState } from 'react';
import { Camera, MapPin, Trash2, Loader2 } from 'lucide-react';
import type { PhotoTerrain, Tache } from '@/types/domain';
import {
  dbAjouterPhoto,
  dbPhotosParTache,
  dbSupprimerPhoto,
} from '@/services/db.service';
import { creerPhotoTerrain, lienCartePhoto } from '@/services/photo.service';
import { useToast } from '@/components/ui';

interface PhotosTacheProps {
  tache: Tache;
}

/**
 * Capture et galerie de photos terrain géolocalisées pour une tâche.
 * 100 % hors-ligne : compression + GPS + stockage IndexedDB immédiats.
 */
export function PhotosTache({ tache }: PhotosTacheProps) {
  const [photos, setPhotos] = useState<PhotoTerrain[]>([]);
  const [chargement, setChargement] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const afficher = useToast((s) => s.afficher);

  useEffect(() => {
    let actif = true;
    void dbPhotosParTache(tache.id).then((p) => {
      if (actif) setPhotos(p.sort((a, b) => b.priseA.localeCompare(a.priseA)));
    });
    return () => {
      actif = false;
    };
  }, [tache.id]);

  const onFichier = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = e.target.files?.[0];
    e.target.value = ''; // permet de reprendre la même photo
    if (!fichier) return;
    setChargement(true);
    try {
      const photo = await creerPhotoTerrain(fichier, tache);
      await dbAjouterPhoto(photo);
      setPhotos((prev) => [photo, ...prev]);
      afficher(
        photo.lat != null ? 'Photo géolocalisée ajoutée' : 'Photo ajoutée (sans GPS)',
        'succes'
      );
    } catch {
      afficher("Échec de l'ajout de la photo", 'erreur');
    } finally {
      setChargement(false);
    }
  };

  const supprimer = async (id: string) => {
    await dbSupprimerPhoto(id);
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="mt-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void onFichier(e)}
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={chargement}
        aria-label="Ajouter une photo géolocalisée"
        className="flex h-11 w-full items-center justify-center gap-2 rounded-input border border-line bg-elevated text-sm font-semibold text-text-secondaire transition-colors duration-120 hover:border-line-lg hover:text-text-primaire disabled:opacity-50"
      >
        {chargement ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <Camera size={15} />
        )}
        {chargement ? 'Traitement…' : '📷 AJOUTER UNE PHOTO'}
        {photos.length > 0 && (
          <span className="mono text-xs text-text-secondaire">
            ({photos.length})
          </span>
        )}
      </button>

      {photos.length > 0 && (
        <div className="mt-2 grid grid-cols-3 gap-2">
          {photos.map((p) => {
            const lien = lienCartePhoto(p);
            return (
              <div
                key={p.id}
                className="group relative overflow-hidden rounded-input border border-line"
              >
                <img
                  src={p.dataUrl}
                  alt={`Photo ${tache.ouvrage}`}
                  className="aspect-square w-full object-cover"
                />
                <button
                  onClick={() => void supprimer(p.id)}
                  aria-label="Supprimer la photo"
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-input border border-line-md bg-base/80 text-statut-nc"
                >
                  <Trash2 size={12} />
                </button>
                {lien ? (
                  <a
                    href={lien}
                    target="_blank"
                    rel="noreferrer"
                    className="absolute bottom-1 left-1 flex items-center gap-1 rounded-input border border-line-md bg-base/80 px-1.5 py-0.5 text-[10px] font-semibold text-statut-conforme"
                  >
                    <MapPin size={10} /> GPS
                  </a>
                ) : (
                  <span className="absolute bottom-1 left-1 rounded-input border border-line-md bg-base/80 px-1.5 py-0.5 text-[10px] font-semibold text-text-secondaire">
                    sans GPS
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
