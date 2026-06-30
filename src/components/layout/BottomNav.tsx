import { NavLink } from 'react-router-dom';
import { NAV_CHEF } from './nav';
import { cn } from '@/components/ui';

/** Navigation chef sur mobile/tablette (barre basse). */
export function BottomNav() {
  return (
    <nav className="flex shrink-0 items-stretch border-t border-line bg-surface lg:hidden">
      {NAV_CHEF.map(({ to, label, icone: Icone }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn(
              'flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] transition-colors duration-120',
              isActive ? 'text-chef' : 'text-text-secondaire'
            )
          }
        >
          <Icone size={18} />
          <span className="font-semibold">{label.split(' ')[0]}</span>
        </NavLink>
      ))}
    </nav>
  );
}
