import { create } from 'zustand';
import { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';

type TypeToast = 'succes' | 'erreur' | 'info';

interface ToastState {
  message: string | null;
  type: TypeToast;
  afficher: (message: string, type?: TypeToast) => void;
  masquer: () => void;
}

export const useToast = create<ToastState>((set) => ({
  message: null,
  type: 'info',
  afficher: (message, type = 'succes') => set({ message, type }),
  masquer: () => set({ message: null }),
}));

const ICONES = {
  succes: CheckCircle2,
  erreur: AlertTriangle,
  info: Info,
};

const COULEURS = {
  succes: '#22C55E',
  erreur: '#EF4444',
  info: '#60A5FA',
};

/** Hôte global du toast — centré en bas, auto-disparition 2,4s. */
export function ToastHost() {
  const { message, type, masquer } = useToast();

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(masquer, 2400);
    return () => clearTimeout(t);
  }, [message, masquer]);

  if (!message) return null;
  const Icone = ICONES[type];

  return (
    <div
      role="status"
      aria-live="polite"
      className="anim-toast fixed bottom-6 left-1/2 z-50 flex items-center gap-2.5
                 rounded-card border border-line-md bg-overlay px-4 py-3"
    >
      <Icone size={18} color={COULEURS[type]} />
      <span className="text-sm text-text-primaire">{message}</span>
    </div>
  );
}
