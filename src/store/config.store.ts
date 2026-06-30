import { create } from 'zustand';
import type { ConfigTelegram, ModeApp } from '@/types/domain';
import {
  CLE_ADMIN_PIN,
  CLE_CONFIG_TELEGRAM,
  dbChargerConfigTelegram,
  dbGet,
  dbSet,
} from '@/services/db.service';

const CONFIG_DEFAUT: ConfigTelegram = {
  tokenBot: '',
  chatIds: {},
  declencheurs: {
    surTacheAjoutee: true,
    surMiseAJourStatut: true,
    surReception: true,
    surRapportJournalier: false,
  },
};

interface JournalNotif {
  id: string;
  horodatage: string;
  ok: boolean;
  cible: string;
  apercu: string;
}

interface StoreConfig {
  mode: ModeApp;
  telegram: ConfigTelegram;
  journalNotifs: JournalNotif[];
  // Sécurité admin (Objectif 1 — restriction d'accès). adminPin vide = libre.
  adminPin: string;
  adminDebloque: boolean; // déverrouillage valable pour la session courante
  hydrate: () => Promise<void>;
  setMode: (mode: ModeApp) => void;
  setTelegram: (patch: Partial<ConfigTelegram>) => void;
  setDeclencheur: (
    cle: keyof ConfigTelegram['declencheurs'],
    valeur: boolean
  ) => void;
  logNotif: (entree: Omit<JournalNotif, 'id' | 'horodatage'>) => void;
  definirPin: (pin: string) => void;
  supprimerPin: () => void;
  deverrouillerAdmin: (pin: string) => boolean;
  verrouillerAdmin: () => void;
}

const CLE_MODE = 'topo_mode';

function lireMode(): ModeApp {
  const v = localStorage.getItem(CLE_MODE);
  return v === 'chef' || v === 'terrain' ? v : 'chef';
}

export const useConfigStore = create<StoreConfig>((set, get) => ({
  mode: lireMode(),
  telegram: CONFIG_DEFAUT,
  journalNotifs: [],
  adminPin: '',
  adminDebloque: false,

  hydrate: async () => {
    const [cfg, pin] = await Promise.all([
      dbChargerConfigTelegram(),
      dbGet<string>(CLE_ADMIN_PIN),
    ]);
    set({
      telegram: cfg ? { ...CONFIG_DEFAUT, ...cfg } : CONFIG_DEFAUT,
      adminPin: pin ?? '',
    });
  },

  setMode: (mode) => {
    localStorage.setItem(CLE_MODE, mode);
    set({ mode });
  },

  setTelegram: (patch) => {
    set((s) => {
      const telegram = { ...s.telegram, ...patch };
      void dbSet(CLE_CONFIG_TELEGRAM, telegram);
      return { telegram };
    });
  },

  setDeclencheur: (cle, valeur) => {
    set((s) => {
      const telegram = {
        ...s.telegram,
        declencheurs: { ...s.telegram.declencheurs, [cle]: valeur },
      };
      void dbSet(CLE_CONFIG_TELEGRAM, telegram);
      return { telegram };
    });
  },

  logNotif: (entree) => {
    set((s) => ({
      journalNotifs: [
        {
          ...entree,
          id: crypto.randomUUID(),
          horodatage: new Date().toISOString(),
        },
        ...s.journalNotifs,
      ].slice(0, 30),
    }));
  },

  definirPin: (pin) => {
    const valeur = pin.trim();
    void dbSet(CLE_ADMIN_PIN, valeur);
    set({ adminPin: valeur, adminDebloque: true });
  },

  supprimerPin: () => {
    void dbSet(CLE_ADMIN_PIN, '');
    set({ adminPin: '', adminDebloque: false });
  },

  deverrouillerAdmin: (pin) => {
    if (get().adminPin && pin.trim() === get().adminPin) {
      set({ adminDebloque: true });
      return true;
    }
    return false;
  },

  verrouillerAdmin: () => set({ adminDebloque: false }),
}));
