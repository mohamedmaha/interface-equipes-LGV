import { LogOut } from 'lucide-react';
import type { RoleApp } from '@/types/auth';
import { useAuthStore } from '@/store/auth.store';
import { NOM_ZONE } from '@/types/constants';

const LABEL_ROLE: Record<RoleApp, string> = {
  admin: 'Administrateur',
  chef: "Chef d'équipe",
  operateur: 'Opérateur',
};

const COULEUR_ROLE: Record<RoleApp, string> = {
  admin: '#A78BFA',
  chef: '#3B82F6',
  operateur: '#F97316',
};

/**
 * Identité de l'utilisateur connecté + déconnexion. N'affiche rien en mode
 * local (aucune session) afin de préserver le comportement existant.
 */
export function UserMenu() {
  const profil = useAuthStore((s) => s.profil);
  const deconnexion = useAuthStore((s) => s.deconnexion);

  if (!profil) return null;

  const couleur = COULEUR_ROLE[profil.role];
  const sousTitre =
    profil.role === 'operateur' && profil.zone
      ? `${LABEL_ROLE[profil.role]} · ${NOM_ZONE[profil.zone]}`
      : LABEL_ROLE[profil.role];

  return (
    <div className="flex items-center gap-2">
      <div className="hidden flex-col items-end leading-none sm:flex">
        <span className="text-xs font-semibold text-text-primaire">
          {profil.nom}
        </span>
        <span className="label-chip" style={{ color: couleur }}>
          {sousTitre}
        </span>
      </div>
      <button
        onClick={() => void deconnexion()}
        aria-label="Se déconnecter"
        title="Se déconnecter"
        className="flex h-8 w-8 items-center justify-center rounded-input border border-line-md bg-elevated text-text-secondaire transition-colors duration-120 hover:border-line-lg hover:text-text-primaire"
      >
        <LogOut size={15} />
      </button>
    </div>
  );
}
