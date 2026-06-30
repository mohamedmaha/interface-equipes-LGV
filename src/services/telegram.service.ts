import type {
  StatistiquesJournalieres,
  StatutTache,
  Tache,
  Zone,
} from '@/types/domain';
import { LABEL_STATUT, NOM_ZONE } from '@/types/constants';

const BASE = 'https://api.telegram.org/bot';

/**
 * Envoie un message Markdown via l'API Telegram Bot.
 * @returns true si l'API répond ok.
 */
export async function envoyerMessageTelegram(
  token: string,
  chatId: string,
  texte: string
): Promise<boolean> {
  if (!token || !chatId) return false;
  try {
    const res = await fetch(`${BASE}${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: texte,
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
      }),
    });
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

function lignePK(t: Tache): string {
  if (!t.pkDepart && !t.pkFin) return '';
  return `\n📍 *PK* ${t.pkDepart}${t.pkFin ? ` → ${t.pkFin}` : ''}`;
}

function typesControle(t: Tache): string {
  const c = [t.pa ? 'PA' : '', t.pc ? 'PC' : ''].filter(Boolean);
  return c.length ? `\n🔎 *Contrôle* ${c.join(' + ')}` : '';
}

/** Message « nouvelle tâche publiée ». */
export function construireMessageTacheAjoutee(tache: Tache, zone: Zone): string {
  return (
    `🆕 *Nouvelle intervention — ${zone.nom}*\n` +
    `*${tache.ouvrage}* · ${tache.nature}\n` +
    `Lot ${tache.lot}` +
    lignePK(tache) +
    typesControle(tache) +
    (tache.description ? `\n📝 ${tache.description}` : '')
  );
}

/** Message de mise à jour de statut (Achevée / Conforme). */
export function construireMessageMiseAJourStatut(
  tache: Tache,
  statut: StatutTache
): string {
  const heure = tache.statutAt ?? '';
  const emoji =
    statut === 'conforme' ? '✅' : statut === 'achevee' ? '🔵' : '⚠️';
  return (
    `${emoji} *${LABEL_STATUT[statut]}*\n` +
    `*${tache.ouvrage}* · ${tache.nature} — ${NOM_ZONE[tache.zone]}` +
    lignePK(tache) +
    (heure ? `\n🕒 ${heure}` : '')
  );
}

/** Message de réserve Non-Conforme (avec flag urgent). */
export function construireMessageReserve(tache: Tache): string {
  return (
    `⚠️ *RÉSERVE — NON CONFORME*\n` +
    `🚨 _Action requise_\n` +
    `*${tache.ouvrage}* · ${tache.nature} — ${NOM_ZONE[tache.zone]}` +
    lignePK(tache) +
    `\n\n📋 *Réserve :* ${tache.note || '(non précisée)'}`
  );
}

/** Message de rapport journalier (résumé du bilan). */
export function construireMessageRapportJournalier(
  stats: StatistiquesJournalieres
): string {
  const lignesZone = stats.parZone
    .map(
      (z) =>
        `• ${NOM_ZONE[z.zone]} — ${z.avancement}% · ✅${z.conformes} ⚠${z.nc}`
    )
    .join('\n');
  return (
    `📊 *RAPPORT JOURNALIER — ${stats.date}*\n` +
    `Réalisation : *${stats.tauxRealisation}%* (${stats.faites}/${stats.total})\n` +
    `Conformité : *${stats.tauxConformite}%*\n\n` +
    `✅ Conformes : ${stats.conformes}\n` +
    `⚠️ Non-conformes : ${stats.nc}\n` +
    `🔵 Achevées : ${stats.achevees}\n` +
    `⚡ Ajouts terrain : ${stats.ajoutsTerrain}\n\n` +
    `*Par zone :*\n${lignesZone}`
  );
}
