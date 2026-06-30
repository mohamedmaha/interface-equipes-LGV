import { Outlet, useLocation } from 'react-router-dom';
import { useConfigStore } from '@/store/config.store';
import { TopBar } from './TopBar';
import { SidePanel } from './SidePanel';
import { BottomNav } from './BottomNav';
import { AlerteCloture } from './AlerteCloture';
import { NAV_CHEF } from './nav';

function titrePage(pathname: string, mode: string): string {
  const item = NAV_CHEF.find((n) => pathname.startsWith(n.to));
  if (mode === 'chef') return item ? item.label : 'Chef de chantier';
  return 'Mode Terrain';
}

export function AppShell() {
  const mode = useConfigStore((s) => s.mode);
  const { pathname } = useLocation();
  const estChef = mode === 'chef';

  return (
    <div className="flex h-full">
      {estChef && <SidePanel />}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar titre={titrePage(pathname, mode)} />
        <main key={pathname} className="anim-fade flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-5xl p-4">
            {estChef && <AlerteCloture />}
            <Outlet />
          </div>
        </main>
        {estChef && <BottomNav />}
      </div>
    </div>
  );
}
