interface ProgressBarProps {
  valeur: number; // 0..100
  couleur: string;
}

/** Barre de progression 4px, remplissage sans arrondi. */
export function ProgressBar({ valeur, couleur }: ProgressBarProps) {
  return (
    <div
      className="h-1 w-full bg-elevated overflow-hidden"
      role="progressbar"
      aria-valuenow={Math.round(valeur)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full transition-all duration-120"
        style={{
          width: `${Math.min(100, Math.max(0, valeur))}%`,
          backgroundColor: couleur,
        }}
      />
    </div>
  );
}
