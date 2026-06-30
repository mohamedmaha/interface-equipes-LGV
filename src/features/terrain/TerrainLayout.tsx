import { type CSSProperties } from 'react';
import { NavLink, Outlet, useParams } from 'react-router-dom';
import type { ZoneId } from '@/types/domain';
import { COULEUR_ZONE, NOM_ZONE, ZONE_IDS } from '@/types/constants';
import { cn } from '@/components/ui';

export function TerrainLayout() {
  const { zoneId } = useParams<{ zoneId: ZoneId }>();
  const zoneActive = (zoneId ?? 'Z1') as ZoneId;
  const accent = COULEUR_ZONE[zoneActive];

  const sousOnglets = [
    { to: `/terrain/${zoneActive}/programme`, label: 'PROGRAMME' },
    { to: `/terrain/${zoneActive}/ajouter`, label: '+ AJOUTER' },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-2">
        {ZONE_IDS.map((z) => {
          const actif = z === zoneActive;
          const couleur = COULEUR_ZONE[z];
          return (
            <NavLink
              key={z}
              to={`/terrain/${z}/programme`}
              className={cn(
                'flex h-12 flex-col items-center justify-center rounded-input border text-xs font-semibold transition-all duration-120',
                !actif &&
                  'border-line bg-surface text-text-secondaire hover:border-line-md'
              )}
              style={
                actif
                  ? {
                      backgroundColor: `${couleur}1A`,
                      borderColor: couleur,
                      color: couleur,
                    }
                  : undefined
              }
            >
              <span className="text-sm font-bold">{z}</span>
              <span className="label-chip">{NOM_ZONE[z]}</span>
            </NavLink>
          );
        })}
      </div>

      <div className="flex gap-2">
        {sousOnglets.map((o) => (
          <NavLink
            key={o.to}
            to={o.to}
            className={({ isActive }) =>
              cn(
                'flex-1 rounded-input border py-2 text-center text-xs font-semibold transition-all duration-120',
                isActive
                  ? 'text-text-primaire'
                  : 'border-line bg-surface text-text-secondaire'
              )
            }
            style={({ isActive }) =>
              (isActive
                ? {
                    borderColor: accent,
                    backgroundColor: `${accent}1A`,
                    color: accent,
                  }
                : {}) as CSSProperties
            }
          >
            {o.label}
          </NavLink>
        ))}
      </div>

      <Outlet />
    </div>
  );
}
