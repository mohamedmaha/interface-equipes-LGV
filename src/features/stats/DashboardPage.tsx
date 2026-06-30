import { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useDashboard } from '@/hooks/useDashboard';
import { useConfigStore } from '@/store/config.store';
import { MetricCard } from '@/components/domain/MetricCard';
import { Button, Card, ProgressBar, useToast } from '@/components/ui';
import { COULEUR_ZONE } from '@/types/constants';

const aujourdhui = () => new Date().toISOString().slice(0, 10);

/** Tableau de bord (Objectif 5) — indicateurs, rendement par équipe, archives. */
export function DashboardPage() {
  const d = useDashboard();
  const date = aujourdhui();
  const adminPin = useConfigStore((s) => s.adminPin);
  const definirPin = useConfigStore((s) => s.definirPin);
  const supprimerPin = useConfigStore((s) => s.supprimerPin);
  const afficher = useToast((s) => s.afficher);
  const [pinSaisi, setPinSaisi] = useState('');

  const enregistrerPin = () => {
    if (pinSaisi.trim().length < 4) {
      afficher('Le code PIN doit comporter au moins 4 caractères', 'erreur');
      return;
    }
    definirPin(pinSaisi);
    setPinSaisi('');
    afficher('Code PIN administrateur enregistré', 'succes');
  };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-bold tracking-[-0.02em]">
        Tableau de bord — <span className="mono text-sm">{date}</span>
      </h2>

      {/* Indicateurs principaux */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          label="Tâches programmées"
          valeur={d.programmees}
          couleur="#F1F5F9"
        />
        <MetricCard
          label="Tâches réalisées"
          valeur={d.realisees}
          couleur="#22C55E"
          sousTexte={`${d.programmees} programmées`}
        />
        <MetricCard
          label="Taux d'avancement"
          valeur={d.tauxAvancement}
          suffixe="%"
          couleur="#60A5FA"
        />
        <MetricCard
          label="Tâches bloquées"
          valeur={d.bloquees}
          couleur="#EF4444"
          sousTexte="Non-conformes"
        />
      </div>

      {/* Rendement par équipe */}
      <Card className="p-4">
        <div className="label-chip mb-3 text-text-secondaire">
          Rendement par équipe
        </div>
        <div className="flex flex-col gap-3">
          {d.rendementParEquipe.map((r) => (
            <div key={r.zone}>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                <span style={{ color: COULEUR_ZONE[r.zone] }}>
                  {r.zoneNom}
                  <span className="ml-2 text-text-secondaire">{r.equipes}</span>
                </span>
                <span className="mono shrink-0 text-text-secondaire">
                  {r.realisees}/{r.total} · {r.rendement}%
                  {r.bloquees > 0 && (
                    <span className="text-statut-nc"> · {r.bloquees} NC</span>
                  )}
                </span>
              </div>
              <ProgressBar valeur={r.rendement} couleur={COULEUR_ZONE[r.zone]} />
            </div>
          ))}
        </div>
      </Card>

      {/* Historique des journées clôturées */}
      <Card className="p-4">
        <div className="label-chip mb-3 text-text-secondaire">
          Historique des journées clôturées ({d.archives.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="label-chip text-text-secondaire">
              <tr className="border-b border-line">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Programmées</th>
                <th className="py-2 pr-3">Réalisées</th>
                <th className="py-2 pr-3">Taux</th>
                <th className="py-2 pr-3">NC</th>
                <th className="py-2 pr-3">Clôturée à</th>
              </tr>
            </thead>
            <tbody>
              {d.archives.map((a) => (
                <tr key={a.date} className="border-b border-line/50">
                  <td className="mono py-2 pr-3 text-text-primaire">{a.date}</td>
                  <td className="py-2 pr-3">{a.stats.total}</td>
                  <td className="py-2 pr-3 text-statut-conforme">
                    {a.stats.faites}
                  </td>
                  <td className="mono py-2 pr-3">{a.stats.tauxRealisation}%</td>
                  <td className="py-2 pr-3 text-statut-nc">{a.stats.nc}</td>
                  <td className="mono py-2 pr-3 text-text-secondaire">
                    {new Date(a.clotureA).toLocaleString('fr-FR', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                </tr>
              ))}
              {d.archives.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-6 text-center text-text-secondaire"
                  >
                    Aucune journée clôturée pour le moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Sécurité administrateur (Objectif 1 — accès restreint) */}
      <Card className="p-4">
        <div className="mb-3 flex items-center gap-2">
          {adminPin ? (
            <ShieldCheck size={16} className="text-statut-conforme" />
          ) : (
            <Lock size={16} className="text-text-secondaire" />
          )}
          <span className="label-chip text-text-secondaire">
            Sécurité administrateur
          </span>
        </div>
        {adminPin ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-text-primaire">
              Le mode CHEF est protégé par un code PIN.
              <span className="ml-1 text-text-secondaire">
                Le mode TERRAIN reste libre pour les équipes.
              </span>
            </p>
            <Button variante="danger" onClick={supprimerPin}>
              Désactiver le PIN
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-text-secondaire">
              Définissez un code PIN pour réserver l'accès au mode CHEF
              (planification, clôture, paramètres). Sans PIN, l'accès reste
              libre.
            </p>
            <div className="flex flex-wrap items-end gap-2">
              <input
                type="password"
                inputMode="numeric"
                value={pinSaisi}
                onChange={(e) => setPinSaisi(e.target.value)}
                placeholder="Code PIN (min. 4)"
                aria-label="Nouveau code PIN administrateur"
                className="mono h-11 w-40 rounded-input border border-line bg-elevated px-3 text-sm text-text-primaire placeholder:text-text-muet focus:border-line-lg focus:outline-none"
              />
              <Button accent="#3B82F6" onClick={enregistrerPin}>
                Activer le PIN
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
