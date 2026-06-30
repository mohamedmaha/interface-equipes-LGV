import { useState } from 'react';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui';

interface PinGateProps {
  onValider: (pin: string) => boolean;
  onAnnuler: () => void;
}

/**
 * Modale de saisie du code PIN administrateur (Objectif 1 — accès restreint).
 * Affichée lors d'une bascule vers le mode CHEF protégé par un PIN.
 */
export function PinGate({ onValider, onAnnuler }: PinGateProps) {
  const [pin, setPin] = useState('');
  const [erreur, setErreur] = useState(false);

  const valider = () => {
    if (!onValider(pin)) {
      setErreur(true);
      setPin('');
    }
  };

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-center justify-center bg-base/80 p-4 backdrop-blur"
      role="dialog"
      aria-modal="true"
      aria-label="Code administrateur"
      onClick={onAnnuler}
    >
      <div
        className="w-full max-w-xs rounded-card border border-line-md bg-overlay p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center gap-2">
          <Lock size={18} color="#3B82F6" />
          <span className="text-sm font-bold">Accès administrateur</span>
        </div>
        <p className="mb-3 text-xs text-text-secondaire">
          Saisissez le code PIN pour accéder au mode chef de chantier.
        </p>
        <input
          type="password"
          inputMode="numeric"
          autoFocus
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            setErreur(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') valider();
          }}
          placeholder="••••"
          aria-label="Code PIN"
          className="mono h-11 w-full rounded-input border border-line bg-elevated px-3 text-center text-lg tracking-[0.4em] text-text-primaire focus:border-line-lg focus:outline-none"
        />
        {erreur && (
          <div
            role="alert"
            aria-live="polite"
            className="mt-2 text-xs text-statut-nc"
          >
            Code incorrect.
          </div>
        )}
        <div className="mt-4 flex gap-2">
          <Button variante="secondaire" className="flex-1" onClick={onAnnuler}>
            Annuler
          </Button>
          <Button accent="#3B82F6" className="flex-1" onClick={valider}>
            Valider
          </Button>
        </div>
      </div>
    </div>
  );
}
