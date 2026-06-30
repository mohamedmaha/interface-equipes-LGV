import { useState } from 'react';
import { HardHat, LogIn, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { Button } from '@/components/ui';

/**
 * Écran de connexion (mode backend Supabase). N'est affiché que lorsqu'un
 * backend est configuré et qu'aucune session n'est active. En mode local,
 * ce composant n'est jamais monté (accès libre conservé).
 */
export function LoginPage() {
  const connexion = useAuthStore((s) => s.connexion);
  const erreur = useAuthStore((s) => s.erreur);
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [enCours, setEnCours] = useState(false);

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnCours(true);
    await connexion(email.trim(), motDePasse);
    setEnCours(false);
  };

  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <form
        onSubmit={(e) => void soumettre(e)}
        className="w-full max-w-sm rounded-card border border-line bg-surface p-6"
      >
        <div className="mb-5 flex items-center gap-2.5">
          <HardHat size={22} color="#F97316" />
          <div className="flex flex-col leading-none">
            <span className="text-sm font-bold tracking-[-0.02em]">
              LGV TopoCHANTIER
            </span>
            <span className="label-chip text-text-secondaire">Connexion</span>
          </div>
        </div>

        <label className="mb-3 flex flex-col gap-1.5">
          <span className="label-chip text-text-secondaire">Email</span>
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="h-11 rounded-input border border-line bg-elevated px-3 text-sm text-text-primaire placeholder:text-text-muet focus:border-line-lg focus:outline-none"
          />
        </label>

        <label className="mb-4 flex flex-col gap-1.5">
          <span className="label-chip text-text-secondaire">Mot de passe</span>
          <input
            type="password"
            autoComplete="current-password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            required
            className="h-11 rounded-input border border-line bg-elevated px-3 text-sm text-text-primaire placeholder:text-text-muet focus:border-line-lg focus:outline-none"
          />
        </label>

        {erreur && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-3 rounded-input border border-statut-nc/40 bg-statut-nc/10 px-3 py-2 text-xs text-statut-nc"
          >
            {erreur}
          </div>
        )}

        <Button
          accent="#F97316"
          className="w-full"
          disabled={enCours}
          icone={
            enCours ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <LogIn size={16} />
            )
          }
        >
          {enCours ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>
    </div>
  );
}
