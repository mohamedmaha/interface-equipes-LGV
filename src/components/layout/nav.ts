import {
  FileText,
  Radio,
  MapPin,
  BarChart3,
  LayoutDashboard,
  ClipboardList,
  Send,
  type LucideIcon,
} from 'lucide-react';

export interface ItemNav {
  to: string;
  label: string;
  icone: LucideIcon;
}

export const NAV_CHEF: ItemNav[] = [
  { to: '/chef/import', label: 'Import PDF', icone: FileText },
  { to: '/chef/live', label: 'Flux en direct', icone: Radio },
  { to: '/chef/zones', label: 'Zones', icone: MapPin },
  { to: '/chef/dashboard', label: 'Tableau de bord', icone: LayoutDashboard },
  { to: '/chef/bilan', label: 'Bilan', icone: BarChart3 },
  { to: '/chef/programme', label: 'Programme', icone: ClipboardList },
  { to: '/chef/telegram', label: 'Telegram', icone: Send },
];
