import { HardHat } from 'lucide-react';
import { useConfigStore } from '@/store/config.store';
import { ModeSwitch } from './ModeSwitch';
import { UserMenu } from './UserMenu';

interface TopBarProps {
  titre: string;
}

export function TopBar({ titre }: TopBarProps) {
  const mode = useConfigStore((s) => s.mode);
  const accent = mode === 'chef' ? '#3B82F6' : '#F97316';

  return (
    <header
      className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-base/95 px-4 backdrop-blur"
      style={{ borderTopColor: accent }}
    >
      <div className="flex items-center gap-2.5">
        <HardHat size={20} color={accent} />
        <div className="flex flex-col leading-none">
          <span className="text-sm font-bold tracking-[-0.02em]">{titre}</span>
          <span className="label-chip text-text-secondaire">
            LGV TOPOCHANTIER
          </span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <ModeSwitch />
        <UserMenu />
      </div>
    </header>
  );
}
