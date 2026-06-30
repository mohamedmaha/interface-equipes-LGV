import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type { Equipe, Zone, ZoneId } from '@/types/domain';
import { ZONES_DEFAUT } from '@/types/constants';
import { dbChargerZones, dbSauverZones } from '@/services/db.service';

interface StoreZones {
  zones: Zone[];
  hydrate: () => Promise<void>;
  getZone: (id: ZoneId) => Zone | undefined;
  ajouterEquipe: (zone: ZoneId, equipe: Omit<Equipe, 'id' | 'zone'>) => void;
  supprimerEquipe: (id: string) => void;
  setChatId: (equipeId: string, chatId: string) => void;
  toutesEquipes: () => Equipe[];
}

export const useZonesStore = create<StoreZones>((set, get) => ({
  zones: ZONES_DEFAUT,

  hydrate: async () => {
    const stockees = await dbChargerZones();
    if (stockees.length > 0) {
      const map = new Map(stockees.map((z) => [z.id, z]));
      const zones = ZONES_DEFAUT.map((d) => map.get(d.id) ?? d);
      set({ zones });
    } else {
      void dbSauverZones(ZONES_DEFAUT);
    }
  },

  getZone: (id) => get().zones.find((z) => z.id === id),

  ajouterEquipe: (zone, equipe) => {
    const nouvelle: Equipe = { ...equipe, id: nanoid(), zone };
    set((s) => {
      const zones = s.zones.map((z) =>
        z.id === zone ? { ...z, equipes: [...z.equipes, nouvelle] } : z
      );
      void dbSauverZones(zones);
      return { zones };
    });
  },

  supprimerEquipe: (id) => {
    set((s) => {
      const zones = s.zones.map((z) => ({
        ...z,
        equipes: z.equipes.filter((e) => e.id !== id),
      }));
      void dbSauverZones(zones);
      return { zones };
    });
  },

  setChatId: (equipeId, chatId) => {
    set((s) => {
      const zones = s.zones.map((z) => ({
        ...z,
        equipes: z.equipes.map((e) =>
          e.id === equipeId ? { ...e, telegramChatId: chatId } : e
        ),
      }));
      void dbSauverZones(zones);
      return { zones };
    });
  },

  toutesEquipes: () => get().zones.flatMap((z) => z.equipes),
}));
