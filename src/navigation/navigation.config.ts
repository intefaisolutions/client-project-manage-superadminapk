import { AppIconName } from '../components/AppIcon';
import { RootStackParamList } from './types';

export interface DrawerMenuItem {
  id: string;
  name: string;
  route: keyof RootStackParamList;
  icon: AppIconName;
  badge?: string;
  description?: string;
  isImplemented?: boolean;
}

/**
 * Super Admin Navigation Registry
 * Mirrors the Web Super Admin Sidebar hierarchy (client-project-manage-front-admin).
 * 1. Super Admin Overview (Dashboard) - Implemented
 * 2. Agency Management (AgencyList) - Implemented (Preserved)
 * 3. Activity & Audit Logs - Pending
 * 4. Roles - Pending
 * 5. Departments Master - Pending
 * 6. Services Catalog - Pending
 * 7. System Settings - Pending
 */
export const SUPER_ADMIN_DRAWER_ITEMS: DrawerMenuItem[] = [
  {
    id: 'overview',
    name: 'Super Admin Overview',
    route: 'Dashboard',
    icon: 'dashboard',
    description: 'Master Console & Metrics',
    isImplemented: true,
  },
  {
    id: 'agencies',
    name: 'Agency Management',
    route: 'AgencyList',
    icon: 'building',
    badge: 'Tenants',
    description: 'Provision & manage agencies',
    isImplemented: true,
  },
  {
    id: 'activity-logs',
    name: 'Activity & Audit Logs',
    route: 'ActivityLogs',
    icon: 'activity',
    description: 'System-wide audit trails',
    isImplemented: true,
  },
  {
    id: 'roles',
    name: 'Roles',
    route: 'Roles',
    icon: 'shield',
    description: 'Roles & permissions matrix',
    isImplemented: true,
  },
  {
    id: 'departments-master',
    name: 'Departments Master',
    route: 'DepartmentsMaster',
    icon: 'layers',
    description: 'Global department templates',
    isImplemented: true,
  },
  {
    id: 'services-catalog',
    name: 'Services Catalog',
    route: 'ServicesCatalog',
    icon: 'briefcase',
    description: 'Master service offerings',
    isImplemented: true,
  },
  {
    id: 'system-settings',
    name: 'System Settings',
    route: 'SystemSettings',
    icon: 'sliders',
    description: 'Platform settings & configs',
    isImplemented: true,
  },
];
