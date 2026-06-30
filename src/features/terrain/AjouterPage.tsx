import { useNavigate, useParams } from 'react-router-dom';
import type { ZoneId } from '@/types/domain';
import { useTasksStore } from '@/store/tasks.store';
import { useNotificationAuto } from '@/hooks/useTelegramNotify';
import { TaskForm } from '@/features/tasks/TaskForm';
import { useToast } from '@/components/ui';
import { COULEUR_ZONE, NOM_ZONE } from '@/types/constants';

export function AjouterPage() {
  const { zoneId } = useParams<{ zoneId: ZoneId }>();
  const zone = (zoneId ?? 'Z1') as ZoneId;
  const ajouter = useTasksStore((s) => s.ajouterTache);
  const { notifierTacheAjoutee } = useNotificationAuto();
  const afficher = useToast((s) => s.afficher);
  const navigate = useNavigate();
  const accent = COULEUR_ZONE[zone];

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-bold tracking-[-0.02em]">
        Ajout terrain —{' '}
        <span style={{ color: accent }}>{NOM_ZONE[zone]}</span>
      </h2>
      <p className="text-xs text-text-secondaire">
        L'intervention sera publiée immédiatement dans le flux du chef.
      </p>
      <TaskForm
        zoneVerrouillee={zone}
        source="terrain"
        accent={accent}
        onSubmit={(brouillon) => {
          const t = ajouter({ ...brouillon, statut: 'en_attente', note: '' });
          notifierTacheAjoutee(t);
          afficher('Intervention terrain publiée ⚡', 'succes');
          navigate(`/terrain/${zone}/programme`);
        }}
      />
    </div>
  );
}
