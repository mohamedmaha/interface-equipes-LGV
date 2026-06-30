import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ModeApp } from '@/types/domain';
import { useConfigStore } from '@/store/config.store';
import { cn } from '@/components/ui';
import { PinGate } from './PinGate';

const COULEUR_MODE: Record<ModeApp, string> = {
  terrain: '#F97316',
  chef: '#3B82F6',
};

export function ModeSwitch() {
  const mode = useConfigStore((s) => s.mode);
  const setMode = useConfigStore((s) => s.setMode);
  const adminPin = useConfigStore((s) => s.adminPin);
  const adminDebloque = useConfigStore((s) => s.adminDebloque);
  const deverrouillerAdmin = useConfigStore((s) => s.deverrouillerAdmin);
  const verrouillerAdmin = useConfigStore((s) => s.verrouillerAdmin);
  const navigate = useNavigate();
  const [pinDemande, setPinDemande] = useState(false);

  const allerChef = () => {
    setMode('chef');
    navigate('/chef/live');
  };

  const basculer = (m: ModeApp) => {
    if (m === 'terrain') {
      // Quitter l'admin reverrouille l'accès pour la prochaine fois.
      verrouillerAdmin();
      setMode('terrain');
      navigate('/terrain');
      return;
    }
    // Mode chef : PIN requis seulement s'il est configuré et non déverrouillé.
    if (adminPin && !adminDebloque) {
      setPinDemande(true);
      return;
    }
    allerChef();
  };

  return (
    <>
      {pinDemande && (
        <PinGate
          onValider={(pin) => {
            const ok = deverrouillerAdmin(pin);
            if (ok) {
              setPinDemande(false);
              allerChef();
            }
            return ok;
          }}
          onAnnuler={() => setPinDemande(false)}
        />
      )}
      <div
        role="tablist"
        aria-label="Mode application"
        className="inline-flex rounded-input border border-line-md bg-elevated p-0.5"
      >
        {(['terrain', 'chef'] as ModeApp[]).map((m) => {
        const actif = mode === m;
        return (
          <button
            key={m}
            role="tab"
            aria-selected={actif}
            onClick={() => basculer(m)}
            className={cn(
              'h-8 rounded-[3px] px-3 text-xs font-semibold uppercase tracking-[0.06em]',
              'transition-all duration-120',
              !actif && 'text-text-secondaire hover:text-text-primaire'
            )}
            style={
              actif
                ? {
                    backgroundColor: `${COULEUR_MODE[m]}1A`,
                    color: COULEUR_MODE[m],
                  }
                : undefined
            }
          >
              {m === 'terrain' ? 'TERRAIN' : 'CHEF'}
            </button>
          );
        })}
      </div>
    </>
  );
}
