import { useZonesStore } from '@/store/zones.store';
import { useTasksStore } from '@/store/tasks.store';
import { useDailyStats } from '@/hooks/useDailyStats';
import { ZoneCard } from '@/components/domain/ZoneCard';

const aujourdhui = () => new Date().toISOString().slice(0, 10);

export function ZonesPage() {
  const zones = useZonesStore((s) => s.zones);
  const taches = useTasksStore((s) => s.taches);
  const stats = useDailyStats();
  const date = aujourdhui();

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
      {zones.map((zone) => {
        const sz = stats.parZone.find((z) => z.zone === zone.id)!;
        const reserves = taches.filter(
          (t) => t.zone === zone.id && t.statut === 'nc' && t.date === date
        );
        return (
          <ZoneCard key={zone.id} zone={zone} stats={sz} reserves={reserves} />
        );
      })}
    </div>
  );
}
