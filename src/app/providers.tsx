import { useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useTasksStore } from '@/store/tasks.store';
import { useZonesStore } from '@/store/zones.store';
import { useFeedStore } from '@/store/feed.store';
import { useConfigStore } from '@/store/config.store';
import { useAuthStore } from '@/store/auth.store';
import { demarrerSyncAuto } from '@/services/sync.service';
import { LoginPage } from '@/features/auth/LoginPage';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

/** Hydrate les stores depuis IndexedDB avant le rendu de l'app. */
export function Providers({ children }: { children: ReactNode }) {
  const [pret, setPret] = useState(false);
  const backendActif = useAuthStore((s) => s.backendActif);
  const profil = useAuthStore((s) => s.profil);

  useEffect(() => {
    void (async () => {
      await Promise.all([
        useZonesStore.getState().hydrate(),
        useTasksStore.getState().hydrate(),
        useFeedStore.getState().hydrate(),
        useConfigStore.getState().hydrate(),
        useAuthStore.getState().hydrate(),
      ]);
      setPret(true);
    })();
  }, []);

  // Synchronisation automatique (no-op si backend non configuré).
  useEffect(() => {
    if (!backendActif || !profil) return;
    const arret = demarrerSyncAuto(() => useAuthStore.getState().profil);
    return arret;
  }, [backendActif, profil]);

  if (!pret) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-text-secondaire">
        Chargement…
      </div>
    );
  }

  // Backend configuré mais pas de session → écran de connexion.
  // En mode local (backend non configuré), accès libre conservé.
  if (backendActif && !profil) {
    return (
      <QueryClientProvider client={queryClient}>
        <LoginPage />
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
