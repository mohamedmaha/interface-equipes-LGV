import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type { EvenementFeed } from '@/types/domain';
import {
  dbAjouterFeed,
  dbChargerFeed,
  dbRemplacerFeed,
} from '@/services/db.service';

interface StoreFeed {
  evenements: EvenementFeed[];
  hydrate: () => Promise<void>;
  pousser: (evt: Omit<EvenementFeed, 'id' | 'horodatage'>) => void;
  vider: () => void;
}

const MAX_FEED = 300;

export const useFeedStore = create<StoreFeed>((set) => ({
  evenements: [],

  hydrate: async () => {
    const events = await dbChargerFeed();
    events.sort((a, b) => b.horodatage.localeCompare(a.horodatage));
    set({ evenements: events.slice(0, MAX_FEED) });
  },

  pousser: (evt) => {
    const evenement: EvenementFeed = {
      ...evt,
      id: nanoid(),
      horodatage: new Date().toISOString(),
    };
    set((s) => ({
      evenements: [evenement, ...s.evenements].slice(0, MAX_FEED),
    }));
    void dbAjouterFeed(evenement);
  },

  vider: () => {
    set({ evenements: [] });
    void dbRemplacerFeed([]);
  },
}));
