import { NavLink } from 'react-router-dom';
import { HardHat } from 'lucide-react';
import { NAV_CHEF } from './nav';
import { cn } from '@/components/ui';

function dateLisible(): string {
  return new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function SidePanel() {
  return (
    <aside className="hidden w-[220px] shrink-0 flex-col border-r border-line bg-surface lg:flex">
      <div className="flex h-14 items-center gap-2.5 border-b border-line px-4">
        <HardHat size={20} color="#3B82F6" />
        <span className="text-sm font-bold tracking-[-0.02em]">
          TopoCHANTIER
        </span>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3">
        {NAV_CHEF.map(({ to, label, icone: Icone }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex h-11 items-center gap-3 rounded-input px-3 text-sm transition-colors duration-120',
                isActive
                  ? 'border border-chef/40 bg-chef/10 text-chef'
                  : 'border border-transparent text-text-secondaire hover:bg-elevated hover:text-text-primaire'
              )
            }
          >
            <Icone size={17} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-line p-4 text-xs text-text-secondaire">
        <div className="label-chip">Aujourd'hui</div>
        <div className="mt-1 capitalize">{dateLisible()}</div>
      </div>
    </aside>
  );
}
