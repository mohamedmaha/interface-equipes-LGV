import { jsPDF } from 'jspdf';
import type {
  ArchiveJournee,
  StatistiquesJournalieres,
  Tache,
} from '@/types/domain';
import { LABEL_STATUT } from '@/types/constants';

const MARGE = 14;

/**
 * Génère et télécharge le PDF du programme réalisé d'une journée (Objectif 2).
 * Mise en page professionnelle : en-tête, synthèse, tableau des réalisations,
 * décomposition par zone, blocs de signature.
 */
export function genererPDFRealise(
  taches: Tache[],
  stats: StatistiquesJournalieres,
  date: string,
  marche: string
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  let y: number;

  // En-tête
  doc.setFillColor(12, 14, 18);
  doc.rect(0, 0, W, 30, 'F');
  doc.setTextColor(241, 245, 249);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('PROGRAMME RÉALISÉ — CLÔTURE JOURNALIÈRE', MARGE, 13);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(marche, MARGE, 19);
  doc.text(`Date : ${date}`, MARGE, 24);
  doc.setDrawColor(100);
  doc.rect(W - MARGE - 28, 6, 28, 18);
  doc.setFontSize(7);
  doc.setTextColor(150);
  doc.text('LOGO ONCF', W - MARGE - 23, 16);

  y = 40;
  doc.setTextColor(20, 20, 20);

  // Synthèse
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('SYNTHÈSE', MARGE, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const synth = [
    `Tâches programmées : ${stats.total}`,
    `Tâches réalisées : ${stats.faites}  (taux ${stats.tauxRealisation}%)`,
    `Conformes : ${stats.conformes}   Non-conformes : ${stats.nc}   Achevées : ${stats.achevees}`,
    `En cours / non démarrées : ${stats.enAttente}   Ajouts terrain : ${stats.ajoutsTerrain}`,
  ];
  for (const l of synth) {
    doc.text(l, MARGE, y);
    y += 5;
  }

  // Tableau des réalisations
  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`DÉTAIL DES RÉALISATIONS (${taches.length})`, MARGE, y);
  y += 6;
  doc.setFontSize(7.5);
  doc.setFillColor(230, 232, 236);
  doc.rect(MARGE, y - 4, W - MARGE * 2, 6, 'F');
  doc.text('ZONE', MARGE + 1, y);
  doc.text('LOT', MARGE + 16, y);
  doc.text('OUVRAGE', MARGE + 28, y);
  doc.text('NATURE', MARGE + 70, y);
  doc.text('PK', MARGE + 95, y);
  doc.text('ÉTAT', MARGE + 120, y);
  doc.text('HEURE', MARGE + 150, y);
  y += 5;
  doc.setFont('helvetica', 'normal');

  for (const t of taches) {
    if (y > 270) {
      doc.addPage();
      y = MARGE;
    }
    doc.text(t.zone, MARGE + 1, y);
    doc.text(t.lot, MARGE + 16, y);
    doc.text(t.ouvrage.slice(0, 24), MARGE + 28, y);
    doc.text(t.nature.slice(0, 14), MARGE + 70, y);
    doc.text(`${t.pkDepart}`, MARGE + 95, y);
    doc.text(LABEL_STATUT[t.statut], MARGE + 120, y);
    doc.text(t.statutAt ?? '—', MARGE + 150, y);
    y += 5;
  }

  if (taches.length === 0) {
    doc.text('Aucune intervention programmée.', MARGE + 1, y);
    y += 6;
  }

  // Réserves (notes NC / commentaires terrain)
  const reserves = taches.filter((t) => t.note.trim());
  if (reserves.length > 0) {
    if (y > 240) {
      doc.addPage();
      y = MARGE;
    }
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`OBSERVATIONS / RÉSERVES (${reserves.length})`, MARGE, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    for (const r of reserves) {
      if (y > 270) {
        doc.addPage();
        y = MARGE;
      }
      const ligne = doc.splitTextToSize(
        `${r.zone} · ${r.ouvrage} : ${r.note}`,
        W - MARGE * 2
      );
      doc.text(ligne, MARGE + 1, y);
      y += Math.max(5, ligne.length * 4);
    }
  }

  // Blocs de signature
  if (y > 235) {
    doc.addPage();
    y = MARGE;
  }
  y = Math.max(y + 14, 255);
  const largeurBloc = (W - MARGE * 2 - 12) / 3;
  const blocs = ['Contrôle Interne', 'Contrôle Externe', 'Contrôle Extérieur'];
  doc.setFontSize(8);
  blocs.forEach((b, i) => {
    const x = MARGE + i * (largeurBloc + 6);
    doc.rect(x, y, largeurBloc, 24);
    doc.text(b, x + 2, y + 5);
  });

  doc.save(`programme-realise-${date}.pdf`);
}

/**
 * Construit l'objet d'archive d'une journée à partir des données vivantes.
 * Snapshot pur (aucune mutation). Utilisé par la clôture (Objectif 3) et
 * réutilisable par une future intégration N8N (export structuré).
 */
export function construireArchiveJournee(params: {
  date: string;
  marche: string;
  taches: Tache[];
  equipes: ArchiveJournee['equipes'];
  stats: StatistiquesJournalieres;
  historique: unknown[];
}): ArchiveJournee {
  const { date, marche, taches, equipes, stats, historique } = params;
  return {
    date,
    marche,
    clotureA: new Date().toISOString(),
    taches: taches.map((t) => ({ ...t })),
    equipes: equipes.map((e) => ({ ...e })),
    commentaires: taches
      .filter((t) => t.note.trim())
      .map((t) => ({ zone: t.zone, ouvrage: t.ouvrage, note: t.note })),
    stats,
    historique,
  };
}
