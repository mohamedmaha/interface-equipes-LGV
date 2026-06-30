import { useMemo, useState } from 'react';
import { Copy, Send, Check } from 'lucide-react';
import { useConfigStore } from '@/store/config.store';
import { useZonesStore } from '@/store/zones.store';
import { useTasksStore } from '@/store/tasks.store';
import {
  construireMessageRapportJournalier,
  envoyerMessageTelegram,
} from '@/services/telegram.service';
import { Button, Card, Input, Toggle, cn, useToast } from '@/components/ui';
import { COULEUR_ZONE, NOM_ZONE, ZONE_IDS } from '@/types/constants';
import type { DeclencheursTelegram, ZoneId } from '@/types/domain';

const DECLENCHEURS: { cle: keyof DeclencheursTelegram; label: string }[] = [
  { cle: 'surTacheAjoutee', label: 'Nouvelle tâche publiée' },
  { cle: 'surMiseAJourStatut', label: 'Statut mis à jour (Achevée / C / NC)' },
  { cle: 'surReception', label: 'Réserve transmise' },
  { cle: 'surRapportJournalier', label: 'Rapport journalier (17h00)' },
];

function Etape({
  num,
  titre,
  children,
}: {
  num: number;
  titre: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full border border-telegram/50 text-xs font-bold text-telegram">
          {num}
        </span>
        <span className="text-sm font-semibold">{titre}</span>
      </div>
      <div className="mt-3 text-sm text-text-secondaire">{children}</div>
    </Card>
  );
}

function BoutonCopier({ texte }: { texte: string }) {
  const [copie, setCopie] = useState(false);
  return (
    <button
      onClick={() => {
        void navigator.clipboard.writeText(texte);
        setCopie(true);
        setTimeout(() => setCopie(false), 1500);
      }}
      className="inline-flex items-center gap-1.5 rounded-input border border-line-md bg-elevated px-2 py-1 text-xs text-text-primaire hover:border-line-lg"
    >
      {copie ? <Check size={13} /> : <Copy size={13} />}
      {copie ? 'Copié' : 'Copier'}
    </button>
  );
}

export function TelegramPage() {
  const telegram = useConfigStore((s) => s.telegram);
  const setTelegram = useConfigStore((s) => s.setTelegram);
  const setDeclencheur = useConfigStore((s) => s.setDeclencheur);
  const journalNotifs = useConfigStore((s) => s.journalNotifs);
  const logNotif = useConfigStore((s) => s.logNotif);
  const zones = useZonesStore((s) => s.zones);
  const ajouterEquipe = useZonesStore((s) => s.ajouterEquipe);
  const equipes = useMemo(() => zones.flatMap((z) => z.equipes), [zones]);
  const afficher = useToast((s) => s.afficher);

  const [equipeTest, setEquipeTest] = useState('');
  const [typeTest, setTypeTest] = useState('Message de test');
  const [nomEquipe, setNomEquipe] = useState('');
  const [zoneEquipe, setZoneEquipe] = useState<ZoneId>('Z1');

  const ajouterEquipeTelegram = () => {
    const nom = nomEquipe.trim();
    if (!nom) {
      afficher('Nom d’équipe requis', 'erreur');
      return;
    }
    ajouterEquipe(zoneEquipe, { nom, membres: [], instrument: '' });
    setNomEquipe('');
    afficher('Équipe ajoutée', 'succes');
  };

  const setChatId = (equipeId: string, chatId: string) =>
    setTelegram({ chatIds: { ...telegram.chatIds, [equipeId]: chatId } });

  const tokenApercu = telegram.tokenBot
    ? `https://api.telegram.org/bot${telegram.tokenBot.slice(0, 8)}…/sendMessage`
    : 'https://api.telegram.org/bot<TOKEN>/sendMessage';

  const envoyerTest = async () => {
    const chatId = telegram.chatIds[equipeTest];
    if (!telegram.tokenBot || !chatId) {
      afficher('Token ou Chat ID manquant', 'erreur');
      logNotif({ ok: false, cible: equipeTest || '—', apercu: typeTest });
      return;
    }
    const texte =
      typeTest === 'Rapport journalier'
        ? construireMessageRapportJournalier(
            useTasksStore
              .getState()
              .getStatsJournalieres(new Date().toISOString().slice(0, 10))
          )
        : `🔔 *Test TopoCHANTIER*\n${typeTest}`;
    const ok = await envoyerMessageTelegram(telegram.tokenBot, chatId, texte);
    logNotif({
      ok,
      cible: equipes.find((e) => e.id === equipeTest)?.nom ?? equipeTest,
      apercu: typeTest,
    });
    afficher(
      ok ? 'Message envoyé' : 'Échec de l’envoi',
      ok ? 'succes' : 'erreur'
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <Etape num={1} titre="Créer le bot via @BotFather">
        <p>Sur Telegram, ouvrez @BotFather et lancez la commande&nbsp;:</p>
        <div className="mt-2 flex items-center gap-2">
          <code className="mono rounded-input border border-line bg-elevated px-2 py-1 text-xs text-text-primaire">
            /newbot
          </code>
          <BoutonCopier texte="/newbot" />
        </div>
      </Etape>

      <Etape num={2} titre="Coller le token bot">
        <Input
          mono
          placeholder="123456789:ABCdef…"
          value={telegram.tokenBot}
          onChange={(e) => setTelegram({ tokenBot: e.target.value })}
        />
        <div className="mono mt-2 break-all text-[11px] text-text-muet">
          {tokenApercu}
        </div>
      </Etape>

      <Etape num={3} titre="Désactiver le mode confidentialité">
        <p>
          Dans @BotFather → <em>Bot Settings → Group Privacy → Turn off</em>,
          afin que le bot puisse recevoir les <code>chat_id</code>.
        </p>
      </Etape>

      <Etape num={4} titre="Chat IDs par équipe">
        <p className="mb-3">
          Ouvrez <code>getUpdates</code> pour récupérer les identifiants&nbsp;:
        </p>
        {telegram.tokenBot && (
          <a
            href={`https://api.telegram.org/bot${telegram.tokenBot}/getUpdates`}
            target="_blank"
            rel="noreferrer"
            className="mb-3 inline-flex items-center gap-1.5 rounded-input border border-telegram/40 bg-telegram/10 px-3 py-1.5 text-xs font-semibold text-telegram"
          >
            Ouvrir getUpdates
          </a>
        )}
        <div className="mb-3 flex flex-wrap items-end gap-2">
          <label className="flex flex-1 flex-col gap-1.5">
            <span className="label-chip text-text-secondaire">
              Nouvelle équipe
            </span>
            <input
              placeholder="Nom de l'équipe"
              value={nomEquipe}
              onChange={(e) => setNomEquipe(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') ajouterEquipeTelegram();
              }}
              className="h-11 rounded-input border border-line bg-elevated px-3 text-sm text-text-primaire placeholder:text-text-muet focus:border-line-lg focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label-chip text-text-secondaire">Zone</span>
            <select
              value={zoneEquipe}
              onChange={(e) => setZoneEquipe(e.target.value as ZoneId)}
              className="h-11 rounded-input border border-line bg-elevated px-3 text-sm text-text-primaire focus:outline-none"
            >
              {ZONE_IDS.map((z) => (
                <option key={z} value={z}>
                  {NOM_ZONE[z]}
                </option>
              ))}
            </select>
          </label>
          <Button accent="#29B6F6" onClick={ajouterEquipeTelegram}>
            Ajouter
          </Button>
        </div>
        <div className="flex flex-col gap-2">
          {equipes.length === 0 ? (
            <div className="rounded-input border border-dashed border-line-md py-4 text-center text-xs text-text-secondaire">
              Aucune équipe configurée.
            </div>
          ) : (
            equipes.map((eq) => (
              <div
                key={eq.id}
                className="flex items-center gap-3 rounded-input border border-line bg-elevated px-3 py-2"
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                  style={{
                    backgroundColor: `${COULEUR_ZONE[eq.zone]}1A`,
                    color: COULEUR_ZONE[eq.zone],
                  }}
                >
                  {eq.zone}
                </span>
                <span className="w-32 shrink-0 truncate text-sm text-text-primaire">
                  {eq.nom}
                </span>
                <input
                  placeholder="chat_id"
                  value={telegram.chatIds[eq.id] ?? ''}
                  onChange={(e) => setChatId(eq.id, e.target.value)}
                  className="mono h-9 flex-1 rounded-input border border-line bg-surface px-2 text-xs text-text-primaire focus:border-line-lg focus:outline-none"
                />
                <Toggle
                  actif={Boolean(telegram.chatIds[eq.id])}
                  onChange={() => {}}
                  accent="#29B6F6"
                  aria-label={`Statut ${eq.nom}`}
                />
              </div>
            ))
          )}
        </div>
      </Etape>

      <Card className="p-4">
        <div className="label-chip mb-3 text-text-secondaire">
          Déclencheurs automatiques
        </div>
        <div className="flex flex-col gap-3">
          {DECLENCHEURS.map(({ cle, label }) => (
            <div key={cle} className="flex items-center justify-between">
              <span className="text-sm text-text-primaire">{label}</span>
              <Toggle
                actif={telegram.declencheurs[cle]}
                onChange={(v) => setDeclencheur(cle, v)}
                accent="#29B6F6"
                aria-label={label}
              />
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <div className="label-chip mb-3 text-text-secondaire">
          Panneau de test
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-1 flex-col gap-1.5">
            <span className="label-chip text-text-secondaire">Équipe</span>
            <select
              value={equipeTest}
              onChange={(e) => setEquipeTest(e.target.value)}
              className="h-11 rounded-input border border-line bg-elevated px-3 text-sm text-text-primaire focus:outline-none"
            >
              <option value="">— choisir —</option>
              {equipes.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.nom}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-1 flex-col gap-1.5">
            <span className="label-chip text-text-secondaire">Type</span>
            <select
              value={typeTest}
              onChange={(e) => setTypeTest(e.target.value)}
              className="h-11 rounded-input border border-line bg-elevated px-3 text-sm text-text-primaire focus:outline-none"
            >
              <option>Message de test</option>
              <option>Nouvelle tâche</option>
              <option>Conforme</option>
              <option>Non-conforme</option>
              <option>Rapport journalier</option>
            </select>
          </label>
          <Button
            accent="#29B6F6"
            icone={<Send size={15} />}
            onClick={() => void envoyerTest()}
          >
            Envoyer
          </Button>
        </div>

        <div className="mt-4">
          <div className="label-chip mb-2 text-text-secondaire">
            Journal de notifications
          </div>
          <div className="flex max-h-60 flex-col gap-1 overflow-y-auto">
            {journalNotifs.length === 0 ? (
              <div className="text-xs text-text-muet">Aucune notification.</div>
            ) : (
              journalNotifs.map((n) => (
                <div
                  key={n.id}
                  className="flex items-center gap-2 text-xs text-text-secondaire"
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      n.ok ? 'bg-statut-conforme' : 'bg-statut-nc'
                    )}
                  />
                  <span className="mono">
                    {new Date(n.horodatage).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                  <span className="truncate">
                    {n.apercu} → {n.cible}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
