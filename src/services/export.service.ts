import { jsPDF } from 'jspdf';
import type { StatistiquesJournalieres, Tache } from '@/types/domain';
import { NOM_ZONE } from '@/types/constants';

interface DonneesRapport {
  stats: StatistiquesJournalieres;
  reserves: Tache[];
  marche: string;
}

const MARGE = 14;

/** Génère le rapport PDF officiel journalier (mise en page ONCF). */
export function exporterRapportPDF(donnees: DonneesRapport): void {
  const { stats, reserves, marche } = donnees;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  let y: number;

  // En-tête
  doc.setFillColor(12, 14, 18);
  doc.rect(0, 0, W, 30, 'F');
  doc.setTextColor(241, 245, 249);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('PLAN DE CONTRÔLE TOPOGRAPHIQUE', MARGE, 13);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(marche, MARGE, 19);
  doc.text(`Date : ${stats.date}`, MARGE, 24);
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
  doc.text('SYNTHÈSE JOURNALIÈRE', MARGE, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const synth = [
    `Taux de réalisation : ${stats.tauxRealisation}%  (${stats.faites}/${stats.total})`,
    `Taux de conformité : ${stats.tauxConformite}%`,
    `Conformes : ${stats.conformes}   Non-conformes : ${stats.nc}   Achevées : ${stats.achevees}`,
    `Ajouts terrain : ${stats.ajoutsTerrain}`,
  ];
  for (const l of synth) {
    doc.text(l, MARGE, y);
    y += 5;
  }

  // Décomposition par zone
  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('DÉCOMPOSITION PAR ZONE', MARGE, y);
  y += 6;
  doc.setFontSize(8);
  doc.setFillColor(230, 232, 236);
  doc.rect(MARGE, y - 4, W - MARGE * 2, 6, 'F');
  doc.text('ZONE', MARGE + 2, y);
  doc.text('TOTAL', MARGE + 50, y);
  doc.text('CONF.', MARGE + 75, y);
  doc.text('NC', MARGE + 100, y);
  doc.text('AVANC.', MARGE + 120, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  for (const z of stats.parZone) {
    doc.text(NOM_ZONE[z.zone], MARGE + 2, y);
    doc.text(String(z.total), MARGE + 50, y);
    doc.text(String(z.conformes), MARGE + 75, y);
    doc.text(String(z.nc), MARGE + 100, y);
    doc.text(`${z.avancement}%`, MARGE + 120, y);
    y += 5;
  }

  // Tableau des réserves
  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`RÉSERVES (${reserves.length})`, MARGE, y);
  y += 6;
  doc.setFontSize(7.5);
  doc.setFillColor(230, 232, 236);
  doc.rect(MARGE, y - 4, W - MARGE * 2, 6, 'F');
  doc.text('ZONE', MARGE + 1, y);
  doc.text('LOT', MARGE + 18, y);
  doc.text('OUVRAGE', MARGE + 30, y);
  doc.text('PK', MARGE + 70, y);
  doc.text('HEURE', MARGE + 95, y);
  doc.text('RÉSERVE', MARGE + 112, y);
  y += 5;
  doc.setFont('helvetica', 'normal');

  for (const r of reserves) {
    if (y > 250) {
      doc.addPage();
      y = MARGE;
    }
    doc.text(r.zone, MARGE + 1, y);
    doc.text(r.lot, MARGE + 18, y);
    doc.text(r.ouvrage.slice(0, 22), MARGE + 30, y);
    doc.text(`${r.pkDepart}`, MARGE + 70, y);
    doc.text(r.statutAt ?? '—', MARGE + 95, y);
    const note = doc.splitTextToSize(r.note || '—', W - MARGE - (MARGE + 112));
    doc.text(note, MARGE + 112, y);
    y += Math.max(5, note.length * 4);
  }

  if (reserves.length === 0) {
    doc.text('Aucune réserve enregistrée.', MARGE + 1, y);
    y += 6;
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

  doc.save(`rapport-topo-${stats.date}.pdf`);
}
