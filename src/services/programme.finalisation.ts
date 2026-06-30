import * as XLSX from 'xlsx';
import type { Tache } from '@/types/domain';
import type { EntreeHistorique } from '@/store/tasks.store';
import { LABEL_PRIORITE, LABEL_STATUT, NOM_ZONE } from '@/types/constants';
import { envoyerMessageTelegram } from './telegram.service';

/**
 * Génère et télécharge le fichier Excel (.xlsx) du programme finalisé.
 * - Feuille « Programme » : programme final consolidé (valeurs actives).
 * - Feuille « Historique » : trace complète des saisies (anciennes/nouvelles).
 */
export function genererExcelProgramme(
  taches: Tache[],
  historique: EntreeHistorique[],
  date: string
): void {
  const lignesProgramme = taches.map((t) => ({
    Zone: NOM_ZONE[t.zone],
    Lot: t.lot,
    Ouvrage: t.ouvrage,
    Intervention: t.nature,
    'PK Départ': t.pkDepart,
    'PK Fin': t.pkFin,
    PA: t.pa ? 'X' : '',
    PC: t.pc ? 'X' : '',
    Priorité: LABEL_PRIORITE[t.priorite],
    'Valeur finale (statut)': LABEL_STATUT[t.statut],
    Description: t.description,
    Réserve: t.note,
    Source: t.source,
    'Heure MAJ': t.statutAt ?? '',
    'Date de mise à jour': t.date,
  }));

  const lignesHistorique = historique.map((h) => ({
    Date: h.date,
    Horodatage: new Date(h.horodatage).toLocaleString('fr-FR'),
    Zone: NOM_ZONE[h.zone],
    Ouvrage: h.ouvrage,
    Champ: h.champ,
    'Valeur précédente': h.valeurPrecedente,
    'Nouvelle valeur': h.valeurNouvelle,
    Responsable: h.utilisateur,
  }));

  const wb = XLSX.utils.book_new();

  const wsProg = XLSX.utils.json_to_sheet(
    lignesProgramme.length
      ? lignesProgramme
      : [{ Zone: '', Intervention: 'Aucune intervention' }]
  );
  XLSX.utils.book_append_sheet(wb, wsProg, 'Programme');

  const wsHist = XLSX.utils.json_to_sheet(
    lignesHistorique.length
      ? lignesHistorique
      : [{ Date: date, Champ: 'Aucun historique' }]
  );
  XLSX.utils.book_append_sheet(wb, wsHist, 'Historique');

  XLSX.writeFile(wb, `programme-${date}.xlsx`);
}

function dateLendemainLisible(): { iso: string; lisible: string } {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const iso = d.toISOString().slice(0, 10);
  const lisible = d.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return { iso, lisible };
}

/**
 * Construit le message Telegram du programme terrain (pour le lendemain),
 * généré automatiquement à partir des données finales.
 */
export function construireMessageProgrammeTerrain(taches: Tache[]): string {
  const { lisible } = dateLendemainLisible();
  const entete = `📋 *Programme terrain du ${lisible}*\n`;

  if (taches.length === 0) {
    return `${entete}\nAucune intervention programmée.\n\nMerci de prendre les dispositions nécessaires.`;
  }

  const parZone = taches.reduce<Record<string, Tache[]>>((acc, t) => {
    (acc[t.zone] ??= []).push(t);
    return acc;
  }, {});

  const corps = Object.entries(parZone)
    .map(([zone, liste]) => {
      const lignes = liste
        .map(
          (t) =>
            `  • ${t.ouvrage} — ${t.nature}` +
            (t.pkDepart ? ` (PK ${t.pkDepart}${t.pkFin ? `→${t.pkFin}` : ''})` : '')
        )
        .join('\n');
      return `*${NOM_ZONE[zone as Tache['zone']]}*\n${lignes}`;
    })
    .join('\n\n');

  return `${entete}\n${corps}\n\nMerci de prendre les dispositions nécessaires.`;
}

/**
 * Diffuse le message du programme à toutes les équipes configurées.
 * Un seul envoi par chat_id distinct. Retourne le nombre d'envois réussis.
 */
export async function diffuserProgrammeTerrain(
  token: string,
  chatIds: string[],
  texte: string
): Promise<number> {
  const uniques = [...new Set(chatIds.filter(Boolean))];
  if (!token || uniques.length === 0) return 0;
  const resultats = await Promise.all(
    uniques.map((id) => envoyerMessageTelegram(token, id, texte))
  );
  return resultats.filter(Boolean).length;
}
