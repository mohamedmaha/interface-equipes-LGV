import { create } from 'zustand';
import type { ProfilUtilisateur } from '@/types/auth';
import {
  getSupabase,
  supabaseConfigure,
  TABLE_PROFILS,
} from '@/services/supabase';

interface StoreAuth {
  /** true si un backend Supabase est configuré (sinon mode local pur). */
  backendActif: boolean;
  /** Profil connecté, ou null. En mode local, reste null (accès libre). */
  profil: ProfilUtilisateur | null;
  /** Hydratation initiale terminée. */
  pret: boolean;
  erreur: string | null;

  hydrate: () => Promise<void>;
  connexion: (email: string, motDePasse: string) => Promise<boolean>;
  deconnexion: () => Promise<void>;
}

/**
 * Charge le profil métier associé à l'utilisateur Supabase courant.
 * Utilise maybeSingle() pour ne PAS lever d'erreur si la ligne `profils`
 * est absente ou masquée par une policy RLS.
 */
async function chargerProfil(userId: string): Promise<ProfilUtilisateur | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const { data } = await sb
      .from(TABLE_PROFILS)
      .select('id, nom, role, zone')
      .eq('id', userId)
      .maybeSingle();
    return (data as ProfilUtilisateur | null) ?? null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<StoreAuth>((set) => ({
  backendActif: supabaseConfigure(),
  profil: null,
  pret: false,
  erreur: null,

  hydrate: async () => {
    const sb = getSupabase();
    if (!sb) {
      // Mode local : aucune authentification requise.
      set({ pret: true, backendActif: false });
      return;
    }
    const { data } = await sb.auth.getSession();
    const userId = data.session?.user.id;
    const profil = userId ? await chargerProfil(userId) : null;
    set({ profil, pret: true, backendActif: true });

    // Suivi des changements de session (refresh / logout distant).
    // IMPORTANT : ne jamais appeler une méthode Supabase « await » DANS ce
    // callback — il détient le verrou d'auth, ce qui provoquerait un
    // interblocage. On diffère donc le chargement du profil hors callback.
    sb.auth.onAuthStateChange((evt, session) => {
      const uid = session?.user.id;
      // Déconnexion explicite uniquement : on efface le profil.
      if (evt === 'SIGNED_OUT' || !uid) {
        set({ profil: null });
        return;
      }
      // Sur connexion / refresh de token : recharger le profil SANS jamais
      // écraser un profil déjà valide par null (évite le retour à l'écran
      // de connexion si la lecture échoue temporairement).
      setTimeout(() => {
        void chargerProfil(uid).then((p) => {
          if (p) set({ profil: p });
        });
      }, 0);
    });
  },

  connexion: async (email, motDePasse) => {
    const sb = getSupabase();
    if (!sb) {
      set({ erreur: 'Backend non configuré.' });
      return false;
    }
    set({ erreur: null });
    const { data, error } = await sb.auth.signInWithPassword({
      email,
      password: motDePasse,
    });
    if (error || !data.user) {
      set({ erreur: 'Identifiants incorrects.' });
      return false;
    }
    // Chargement du profil métier (rôle/zone). Si la ligne `profils` est
    // absente, on connecte tout de même avec un profil minimal afin de ne
    // jamais rester bloqué sur l'écran de connexion.
    let profil: ProfilUtilisateur | null = null;
    try {
      profil = await chargerProfil(data.user.id);
    } catch {
      profil = null;
    }
    if (!profil) {
      profil = {
        id: data.user.id,
        nom: data.user.email ?? 'Utilisateur',
        role: 'operateur',
        zone: null,
      };
    }
    set({ profil });
    return true;
  },

  deconnexion: async () => {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    set({ profil: null });
  },
}));
