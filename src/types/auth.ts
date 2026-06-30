import type { ZoneId } from './domain';

/** Rôle applicatif (aligné sur le type Postgres role_app). */
export type RoleApp = 'admin' | 'chef' | 'operateur';

/** Profil de l'utilisateur connecté (table `profils`). */
export interface ProfilUtilisateur {
  id: string;
  nom: string;
  role: RoleApp;
  zone: ZoneId | null; // zone d'affectation (operateur) ; null pour admin/chef
}
