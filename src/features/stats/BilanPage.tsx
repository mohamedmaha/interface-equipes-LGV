import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTasksStore } from '@/store/tasks.store';
import { useDailyStats } from '@/hooks/useDailyStats';
import { useNotificationAuto } from '@/hooks/useTelegramNotify';
import { exporterRapportPDF } from '@/services/export.service';
import { MetricCard } from '@/components/domain/MetricCard';
import { Button, Card, ProgressBar } from '@/components/ui';
import { COULEUR_ZONE, MARCHE_DEFAUT, NOM_ZONE } from '@/types/constants';

const aujourdhui = () => new Date().toISOString().slice(0, 10);

export function BilanPage() {
  const stats = useDailyStats();
  const taches = useTasksStore((s) => s.taches);
  const { envoyerRapportJournalier } = useNotificationAuto();
  const date = aujourdhui();

  const reserves = taches.filter((t) => t.statut === 'nc' && t.date === date);

  const dataBarres = stats.parZone.map((z) => ({
    zone: NOM_ZONE[z.zone],
    Conformes: z.conformes,
    NC: z.nc,
  }));

  const dataDonut = [
    { nom: 'Conforme', valeur: stats.conformes, couleur: '#22C55E' },
    { nom: 'Non-conforme', valeur: stats.nc, couleur: '#EF4444' },
    { nom: 'En attente', valeur: stats.enAttente, couleur: '#475569' },
    { nom: 'Achevée', valeur: stats.achevees, couleur: '#60A5FA' },
  ].filter((d) => d.valeur > 0);

  const exporter = () =>
    exporterRapportPDF({ stats, reserves, marche: MARCHE_DEFAUT });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-[-0.02em]">
          Bilan journalier — <span className="mono text-sm">{date}</span>
        </h2>
        <div className="flex gap-2">
          <Button variante="secondaire" onClick={envoyerRapportJournalier}>
            ✈️ Envoyer Telegram
          </Button>
          <Button
            accent="#3B82F6"
            icone={<Download size={15} />}
            onClick={exporter}
          >
            Export PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <MetricCard
          label="Taux de réalisation"
          valeur={stats.tauxRealisation}
          suffixe="%"
          couleur="#60A5FA"
          sousTexte={`${stats.faites}/${stats.total}`}
        />
        <MetricCard
          label="Taux de conformité"
          valeur={stats.tauxConformite}
          suffixe="%"
          couleur="#22C55E"
          sousTexte={`${stats.conformes}/${stats.faites} faites`}
        />
      </div>

      <Card className="p-4">
        <div className="label-chip mb-3 text-text-secondaire">
          Avancement par zone
        </div>
        <div className="flex flex-col gap-3">
          {stats.parZone.map((z) => (
            <div key={z.zone}>
              <div className="mb-1 flex justify-between text-xs">
                <span style={{ color: COULEUR_ZONE[z.zone] }}>
                  {NOM_ZONE[z.zone]}
                </span>
                <span className="mono text-text-secondaire">
                  {z.avancement}%
                </span>
              </div>
              <ProgressBar
                valeur={z.avancement}
                couleur={COULEUR_ZONE[z.zone]}
              />
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <div className="label-chip mb-3 text-text-secondaire">
            Conformes vs NC par zone
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dataBarres}>
                <XAxis
                  dataKey="zone"
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    background: '#222A3A',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Conformes" fill="#22C55E" radius={[2, 2, 0, 0]} />
                <Bar dataKey="NC" fill="#EF4444" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <div className="label-chip mb-3 text-text-secondaire">
            Répartition des statuts
          </div>
          <div className="h-56">
            {dataDonut.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-text-secondaire">
                Aucune donnée
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={dataDonut}
                    dataKey="valeur"
                    nameKey="nom"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {dataDonut.map((d) => (
                      <Cell key={d.nom} fill={d.couleur} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: '#222A3A',
                      border: '1px solid rgba(255,255,255,0.16)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="label-chip mb-3 text-text-secondaire">
          Tableau des réserves ({reserves.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="label-chip text-text-secondaire">
              <tr className="border-b border-line">
                <th className="py-2 pr-3">Zone</th>
                <th className="py-2 pr-3">Lot</th>
                <th className="py-2 pr-3">Ouvrage</th>
                <th className="py-2 pr-3">PK</th>
                <th className="py-2 pr-3">Heure</th>
                <th className="py-2 pr-3">Réserve</th>
              </tr>
            </thead>
            <tbody>
              {reserves.map((r) => (
                <tr key={r.id} className="border-b border-line/50">
                  <td
                    className="py-2 pr-3"
                    style={{ color: COULEUR_ZONE[r.zone] }}
                  >
                    {r.zone}
                  </td>
                  <td className="py-2 pr-3">{r.lot}</td>
                  <td className="mono py-2 pr-3">{r.ouvrage}</td>
                  <td className="mono py-2 pr-3">{r.pkDepart}</td>
                  <td className="mono py-2 pr-3">{r.statutAt ?? '—'}</td>
                  <td className="py-2 pr-3 text-text-primaire">
                    {r.note || '—'}
                  </td>
                </tr>
              ))}
              {reserves.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-6 text-center text-text-secondaire"
                  >
                    Aucune réserve enregistrée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
