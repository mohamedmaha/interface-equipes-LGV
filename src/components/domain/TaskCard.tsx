import { useState } from 'react';
import { Send } from 'lucide-react';
import type { StatutTache, Tache } from '@/types/domain';
import {
  COULEUR_PRIORITE,
  COULEUR_STATUT,
  COULEUR_ZONE,
  ICONE_NATURE,
  LABEL_PRIORITE,
  LABEL_STATUT,
} from '@/types/constants';
import { Chip, cn } from '@/components/ui';
import { PhotosTache } from './PhotosTache';

interface TaskCardProps {
  tache: Tache;
  onStatut?: (statut: StatutTache) => void;
  onNote?: (note: string) => void;
  interactive?: boolean;
}

const ACTIONS: { statut: StatutTache; emoji: string; label: string }[] = [
  { statut: 'achevee', emoji: '✔', label: 'ACHEVÉE' },
  { statut: 'conforme', emoji: '✅', label: 'CONFORME' },
  { statut: 'nc', emoji: '⚠', label: 'NON CONF.' },
];

export function TaskCard({
  tache,
  onStatut,
  onNote,
  interactive = true,
}: TaskCardProps) {
  const [noteOuverte, setNoteOuverte] = useState(tache.statut === 'nc');
  const [brouillon, setBrouillon] = useState(tache.note);
  const couleurZone = COULEUR_ZONE[tache.zone];
  const faite = tache.statut !== 'en_attente';

  const choisir = (statut: StatutTache) => {
    onStatut?.(statut);
    if (statut === 'nc') setNoteOuverte(true);
  };

  const transmettre = () => {
    onNote?.(brouillon);
    setNoteOuverte(false);
  };

  return (
    <div
      className={cn(
        'rounded-card bg-surface border border-line transition-all duration-120',
        faite && tache.statut !== 'nc' && 'opacity-75'
      )}
      style={{ borderLeft: `3px solid ${COULEUR_PRIORITE[tache.priorite]}` }}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <span className="text-xl leading-none" aria-hidden>
            {ICONE_NATURE[tache.nature]}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-text-primaire">
              {tache.description || tache.nature}
            </div>
            <div className="mono mt-0.5 text-xs" style={{ color: couleurZone }}>
              {tache.ouvrage}
            </div>
            {(tache.pkDepart || tache.pkFin) && (
              <div className="mono mt-0.5 text-[11px] text-text-secondaire">
                {tache.pkDepart}
                {tache.pkFin && ` → ${tache.pkFin}`}
              </div>
            )}
          </div>
          {tache.source === 'terrain' && (
            <Chip couleur="#FACC15" variante="plein">
              ⚡ TERRAIN
            </Chip>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <Chip>{tache.lot}</Chip>
          <Chip>{tache.nature}</Chip>
          {tache.pa && <Chip couleur="#A78BFA">PA</Chip>}
          {tache.pc && <Chip couleur="#38BDF8">PC</Chip>}
          <Chip couleur={COULEUR_PRIORITE[tache.priorite]}>
            {LABEL_PRIORITE[tache.priorite]}
          </Chip>
          <Chip couleur={COULEUR_STATUT[tache.statut]} variante="plein">
            {LABEL_STATUT[tache.statut]}
          </Chip>
          {tache.statutAt && (
            <Chip>
              <span className="mono">{tache.statutAt}</span>
            </Chip>
          )}
        </div>

        {interactive && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {ACTIONS.map((a) => {
              const actif = tache.statut === a.statut;
              const couleur = COULEUR_STATUT[a.statut];
              return (
                <button
                  key={a.statut}
                  onClick={() => choisir(a.statut)}
                  aria-label={a.label}
                  aria-pressed={actif}
                  className={cn(
                    'flex h-11 items-center justify-center gap-1.5 rounded-input',
                    'border text-xs font-semibold transition-all duration-120',
                    !actif &&
                      'border-line bg-elevated text-text-secondaire hover:border-line-lg'
                  )}
                  style={
                    actif
                      ? {
                          backgroundColor: couleur,
                          borderColor: couleur,
                          color: '#0C0E12',
                        }
                      : undefined
                  }
                >
                  <span aria-hidden>{a.emoji}</span>
                  {a.label}
                </button>
              );
            })}
          </div>
        )}

        {interactive && noteOuverte && (
          <div className="anim-slide mt-3">
            <textarea
              value={brouillon}
              onChange={(e) => setBrouillon(e.target.value)}
              placeholder="Décrire la réserve…"
              className="min-h-[64px] w-full rounded-input border border-statut-nc/40 bg-elevated px-3 py-2 text-sm text-text-primaire placeholder:text-text-muet focus:border-statut-nc focus:outline-none"
            />
            <button
              onClick={transmettre}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-input border border-statut-nc/40 bg-statut-nc/10 text-sm font-semibold text-statut-nc transition-colors duration-120 hover:bg-statut-nc/20"
            >
              <Send size={15} /> 📤 TRANSMETTRE AU CHEF
            </button>
          </div>
        )}

        {!noteOuverte && tache.note && (
          <div className="mt-3 rounded-input border-l-[3px] border-statut-nc bg-statut-nc/10 px-3 py-2 text-xs text-text-primaire">
            RÉSERVE : {tache.note}
          </div>
        )}

        {interactive && <PhotosTache tache={tache} />}
      </div>
    </div>
  );
}
