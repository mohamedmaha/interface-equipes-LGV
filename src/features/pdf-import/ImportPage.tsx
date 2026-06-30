import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, FileText, Loader2 } from 'lucide-react';
import {
  parserProgrammeJournalierPDF,
  type ResultatParsage,
} from '@/services/pdf.parser';
import { useTasksStore } from '@/store/tasks.store';
import { useNotificationAuto } from '@/hooks/useTelegramNotify';
import { Button, Card, Chip, cn, useToast } from '@/components/ui';
import { COULEUR_ZONE } from '@/types/constants';
import type { ZoneId } from '@/types/domain';

export function ImportPage() {
  const [survol, setSurvol] = useState(false);
  const [chargement, setChargement] = useState(false);
  const [journal, setJournal] = useState<string[]>([]);
  const [resultat, setResultat] = useState<ResultatParsage | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const importer = useTasksStore((s) => s.importerDepuisPDF);
  const { notifierTacheAjoutee } = useNotificationAuto();
  const afficher = useToast((s) => s.afficher);
  const navigate = useNavigate();

  const lancer = async (fichier: File) => {
    setChargement(true);
    setResultat(null);
    setJournal([]);
    const res = await parserProgrammeJournalierPDF(fichier);
    for (let i = 0; i < res.journal.length; i++) {
      await new Promise((r) => setTimeout(r, 30));
      setJournal((j) => [...j, res.journal[i]]);
    }
    setResultat(res);
    setChargement(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setSurvol(false);
    const f = e.dataTransfer.files[0];
    if (f) void lancer(f);
  };

  const confirmer = () => {
    if (!resultat) return;
    const info = {
      date: resultat.date,
      marche: resultat.marche,
      importeA: new Date().toISOString(),
      nombreTaches: resultat.taches.length,
    };
    const creees = importer(resultat.taches, info);
    creees.forEach(notifierTacheAjoutee);
    afficher(`${creees.length} interventions importées`, 'succes');
    navigate('/chef/programme');
  };

  const compteParZone = (z: ZoneId) =>
    resultat?.taches.filter((t) => t.zone === z).length ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setSurvol(true);
        }}
        onDragLeave={() => setSurvol(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed px-6 py-12 text-center transition-colors duration-120',
          survol ? 'border-terrain bg-elevated' : 'border-line-md bg-surface'
        )}
      >
        {chargement ? (
          <Loader2 size={32} className="animate-spin text-terrain" />
        ) : (
          <UploadCloud size={32} className="text-text-secondaire" />
        )}
        <div>
          <div className="text-sm font-semibold text-text-primaire">
            Déposer le Plan de Contrôle Topographique (PDF)
          </div>
          <div className="mt-1 text-xs text-text-secondaire">
            Glisser-déposer ou cliquer pour sélectionner
          </div>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void lancer(f);
          }}
        />
      </div>

      {journal.length > 0 && (
        <Card className="p-4">
          <div className="label-chip mb-2 text-text-secondaire">
            Journal de parsing
          </div>
          <div className="mono flex flex-col gap-0.5 text-[11px] text-text-secondaire">
            {journal.map((l, i) => (
              <div key={i} className="anim-fade">
                <span className="text-text-muet">›</span> {l}
              </div>
            ))}
          </div>
        </Card>
      )}

      {resultat && resultat.taches.length > 0 && (
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText size={16} className="text-terrain" />
              <span className="text-sm font-semibold">
                {resultat.taches.length} interventions —{' '}
                <span className="mono text-xs">
                  Z1:{compteParZone('Z1')} · Z2:{compteParZone('Z2')} · Z3:
                  {compteParZone('Z3')}
                </span>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="label-chip text-text-secondaire">
                <tr className="border-b border-line">
                  <th className="py-2 pr-2">Zone</th>
                  <th className="py-2 pr-2">Lot</th>
                  <th className="py-2 pr-2">Ouvrage</th>
                  <th className="py-2 pr-2">Nature</th>
                  <th className="py-2 pr-2">PK</th>
                  <th className="py-2 pr-2">PA/PC</th>
                </tr>
              </thead>
              <tbody>
                {resultat.taches.map((t, i) => (
                  <tr key={i} className="border-b border-line/50">
                    <td className="py-1.5 pr-2">
                      <Chip couleur={COULEUR_ZONE[t.zone]} variante="plein">
                        {t.zone}
                      </Chip>
                    </td>
                    <td className="py-1.5 pr-2">{t.lot}</td>
                    <td className="mono py-1.5 pr-2">{t.ouvrage}</td>
                    <td className="py-1.5 pr-2">{t.nature}</td>
                    <td className="mono py-1.5 pr-2">
                      {t.pkDepart}
                      {t.pkFin && `→${t.pkFin}`}
                    </td>
                    <td className="py-1.5 pr-2">
                      {t.pa && 'PA '}
                      {t.pc && 'PC'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Button accent="#F97316" className="mt-4 w-full" onClick={confirmer}>
            IMPORTER ({resultat.taches.length} tâches)
          </Button>
        </Card>
      )}

      {resultat && resultat.erreurs.length > 0 && (
        <Card className="border-statut-nc/40 p-4" accentGauche="#EF4444">
          {resultat.erreurs.map((e, i) => (
            <div key={i} className="text-sm text-statut-nc" role="alert">
              {e}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
