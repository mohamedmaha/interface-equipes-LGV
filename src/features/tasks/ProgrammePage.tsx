import { useRef, useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { useTasksStore } from '@/store/tasks.store';
import { useConfigStore } from '@/store/config.store';
import { useNotificationAuto } from '@/hooks/useTelegramNotify';
import {
  construireMessageProgrammeTerrain,
  diffuserProgrammeTerrain,
  genererExcelProgramme,
} from '@/services/programme.finalisation';
import { genererPDFRealise } from '@/services/cloture.service';
import { MARCHE_DEFAUT } from '@/types/constants';
import { TaskForm } from './TaskForm';
import { TaskCard } from '@/components/domain/TaskCard';
import { Button, useToast } from '@/components/ui';

const aujourdhui = () => new Date().toISOString().slice(0, 10);

export function ProgrammePage() {
  const taches = useTasksStore((s) => s.taches);
  const ajouter = useTasksStore((s) => s.ajouterTache);
  const marquerFinalisation = useTasksStore((s) => s.marquerFinalisation);
  const cloturerJournee = useTasksStore((s) => s.cloturerJournee);
  const telegram = useConfigStore((s) => s.telegram);
  const { notifierTacheAjoutee } = useNotificationAuto();
  const afficher = useToast((s) => s.afficher);
  const [finalisation, setFinalisation] = useState(false);
  const [cloture, setCloture] = useState(false);
  const verrouFinalisation = useRef(false);
  const verrouCloture = useRef(false);
  const date = aujourdhui();

  const duJour = taches.filter((t) => t.date === date);
  const programme = duJour.filter((t) => t.source !== 'terrain');
  const terrain = duJour.filter((t) => t.source === 'terrain');

  const terminerProgramme = async () => {
    // Verrou synchrone : garantit un seul envoi même sur clics rapprochés.
    if (verrouFinalisation.current) return;
    verrouFinalisation.current = true;
    setFinalisation(true);
    try {
      const historiqueJour = useTasksStore
        .getState()
        .getHistoriqueParDate(date);

      // Génération + téléchargement automatique du fichier Excel
      genererExcelProgramme(duJour, historiqueJour, date);

      // Notification Telegram des équipes terrain (un seul envoi)
      const texte = construireMessageProgrammeTerrain(duJour);
      const cibles = Object.values(telegram.chatIds);
      const envois = await diffuserProgrammeTerrain(
        telegram.tokenBot,
        cibles,
        texte
      );

      marquerFinalisation(date);

      if (envois > 0) {
        afficher(`Programme finalisé · Excel + ${envois} équipe(s)`, 'succes');
      } else {
        afficher('Programme finalisé · Excel téléchargé', 'succes');
      }
    } catch {
      afficher('Échec de la finalisation', 'erreur');
    } finally {
      verrouFinalisation.current = false;
      setFinalisation(false);
    }
  };

  /**
   * Clôture de la journée (Objectifs 2 & 3) : exports Excel + PDF du réalisé,
   * archivage immuable, puis réinitialisation automatique pour le jour N+1.
   */
  const cloturerLaJournee = async () => {
    if (verrouCloture.current) return; // un seul traitement par clôture
    verrouCloture.current = true;
    setCloture(true);
    try {
      const etat = useTasksStore.getState();
      const stats = etat.getStatsJournalieres(date);
      const historiqueJour = etat.getHistoriqueParDate(date);

      // 1. Exports automatiques (téléchargement immédiat) — avant reset.
      genererExcelProgramme(duJour, historiqueJour, date);
      genererPDFRealise(duJour, stats, date, MARCHE_DEFAUT);

      // 2. Archive immuable + réinitialisation N+1.
      await cloturerJournee(date);

      afficher('Journée clôturée · Excel + PDF · archivée', 'succes');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Échec de la clôture';
      afficher(msg, 'erreur');
    } finally {
      verrouCloture.current = false;
      setCloture(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <section>
        <h2 className="mb-3 text-lg font-bold tracking-[-0.02em]">
          Nouvelle intervention
        </h2>
        <TaskForm
          source="chef"
          accent="#3B82F6"
          onSubmit={(brouillon) => {
            const t = ajouter({ ...brouillon, statut: 'en_attente', note: '' });
            notifierTacheAjoutee(t);
            afficher('Intervention publiée', 'succes');
          }}
        />
      </section>

      <section>
        <h3 className="mb-3 label-chip text-text-secondaire">
          Programme du jour ({programme.length})
        </h3>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {programme.length === 0 ? (
            <div className="col-span-full rounded-card border border-dashed border-line-md py-10 text-center text-sm text-text-secondaire">
              Aucune intervention. Importez un PDF ou ajoutez-en une.
            </div>
          ) : (
            programme.map((t) => (
              <TaskCard key={t.id} tache={t} interactive={false} />
            ))
          )}
        </div>
      </section>

      {terrain.length > 0 && (
        <section>
          <h3 className="mb-3 label-chip" style={{ color: '#FACC15' }}>
            ⚡ Ajouts terrain ({terrain.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {terrain.map((t) => (
              <TaskCard key={t.id} tache={t} interactive={false} />
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3 border-t border-line pt-4">
        <Button
          accent="#3B82F6"
          className="w-full"
          disabled={finalisation || duJour.length === 0}
          icone={<CheckCircle2 size={16} />}
          onClick={() => void terminerProgramme()}
        >
          {finalisation ? 'Finalisation…' : 'Terminer le programme'}
        </Button>

        <Button
          accent="#22C55E"
          className="w-full"
          disabled={cloture || duJour.length === 0}
          icone={<Lock size={16} />}
          onClick={() => void cloturerLaJournee()}
        >
          {cloture ? 'Clôture en cours…' : 'Clôturer la journée'}
        </Button>
      </section>
    </div>
  );
}
