import { request } from './client';

export interface RolePermissionItem {
  module: string;
  action: string[];
}

export interface ModulePermissionDefinition {
  module: string;
  label: string;
  description: string;
  actions: string[];
}

export const APP_MODULE_PERMISSIONS: ModulePermissionDefinition[] = [
  {
    module: 'dashboard',
    label: 'Dashboard & Analytics',
    description: 'Operational overview, performance KPIs, and executive dashboards.',
    actions: ['view'],
  },
  {
    module: 'user',
    label: 'Team & Staff Members',
    description: 'Internal agency team directory, employee profiles, and staff assignments.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'department',
    label: 'Departments',
    description: 'Agency organizational structure, departments, and units.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'client',
    label: 'Clients & Brands',
    description: 'Client accounts, brand profiles, contacts, and account management.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'project',
    label: 'Projects',
    description: 'Client projects, campaign management, timelines, and deliverables.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'task',
    label: 'Tasks & Workflow',
    description: 'Operational tasks, subtasks, assignments, deadlines, and progress tracking.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'lead',
    label: 'Leads & CRM',
    description: 'Prospects, pipeline stages, lead conversion, and client acquisition.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'quotation',
    label: 'Quotations & Estimates',
    description: 'Commercial proposals, pricing estimates, client sharing, and approvals.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'invoice',
    label: 'Invoices & Billing',
    description: 'Billing statements, client invoices, payment status, and receipts.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'agreement',
    label: 'Agreements & Contracts',
    description: 'Client contracts, legal agreements, versions, and digital signatures.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'role',
    label: 'Roles & Access Control',
    description: 'Custom agency roles, dynamic RBAC permission scopes, and policies.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'finance',
    label: 'Finance & Accounts',
    description: 'Financial dashboard, agency expenses, cost centers, and profitability reports.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'chat',
    label: 'Communication Hub / Chats',
    description: 'Internal team chats, client channels, messaging, and group channels.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'client_file',
    label: 'Client Files & Assets',
    description: 'File repository, brand assets, folder management, and cloud drive access.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'content',
    label: 'Content & Copywriting',
    description: 'Social posts, copy drafts, editorial calendar, and creative briefs.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'calendar',
    label: 'Calendar & Schedules',
    description: 'Agency master calendar, publishing schedules, deadlines, and meetings.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'shoot',
    label: 'Shoots & Video Production',
    description: 'Production shoots, video planning, crew assignments, and logistics.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'approval',
    label: 'Approvals & Reviews',
    description: 'Creative and content review workflows, client sign-offs, and approvals.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'sop',
    label: 'SOPs & Guidelines',
    description: 'Standard operating procedures, quality guidelines, and training materials.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'service',
    label: 'Services Master Catalog',
    description: 'Agency services catalog, deliverable definitions, and pricing items.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'service_category',
    label: 'Service Categories',
    description: 'Categorization and groupings of agency service offerings.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'performance',
    label: 'Marketing Performance',
    description: 'Meta/Google ads performance tracking, SEO analytics, and ROAS metrics.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'report',
    label: 'Reports & Analytics',
    description: 'Executive reporting, monthly performance summaries, and client analytics.',
    actions: ['view', 'create', 'updated', 'delete'],
  },
  {
    module: 'activity_log',
    label: 'Audit & Activity Logs',
    description: 'System-wide activity audit trails, security logs, and history tracking.',
    actions: ['view'],
  },
  {
    module: 'setting',
    label: 'Agency Operating Settings',
    description: 'Operating parameters, working hours, company branding, and configurations.',
    actions: ['view', 'updated'],
  },
];

export interface AssignedUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  designation?: string;
  status?: string;
}

export interface RoleItem {
  _id: string;
  name: string;
  description?: string;
  permissions: RolePermissionItem[];
  permissionCodes?: string[];
  permissionsCount?: number;
  status: 'ACTIVE' | 'INACTIVE';
  agencyId?: string;
  userCount?: number;
  users?: AssignedUser[];
  createdAt?: string;
  updatedAt?: string;
}

export interface RoleStats {
  totalRoles: number;
  activeRoles: number;
  inactiveRoles: number;
  totalPermissions: number;
}

export const extractPermissionCodes = (role: RoleItem): string[] => {
  const codes: string[] = [];
  if (role.permissions && Array.isArray(role.permissions)) {
    for (const item of role.permissions as any[]) {
      if (typeof item === 'object' && item !== null && 'module' in item) {
        const mod = String(item.module || '').trim().toLowerCase();
        const actions = Array.isArray(item.action) ? item.action : [item.action];
        for (const act of actions) {
          if (act) codes.push(`${mod}.${String(act).trim().toLowerCase()}`);
        }
      } else if (typeof item === 'string') {
        codes.push(item.toLowerCase());
      }
    }
  } else if (role.permissions && typeof role.permissions === 'object') {
    for (const [mod, actions] of Object.entries(role.permissions)) {
      if (Array.isArray(actions)) {
        for (const act of actions) {
          codes.push(`${mod.toLowerCase()}.${String(act).trim().toLowerCase()}`);
        }
      }
    }
  }
  if (role.permissionCodes && Array.isArray(role.permissionCodes)) {
    codes.push(...role.permissionCodes.map((c) => c.toLowerCase()));
  }
  return Array.from(new Set(codes));
};

export const formatPermissionsForPayload = (codes: string[]): RolePermissionItem[] => {
  const permMap: Record<string, string[]> = {};
  for (const code of codes) {
    if (typeof code === 'string' && code.includes('.')) {
      const [mod, ...rest] = code.split('.');
      const act = rest.join('.');
      if (mod && act) {
        const cleanMod = mod.trim().toLowerCase();
        const cleanAct = act.trim().toLowerCase();
        if (!permMap[cleanMod]) permMap[cleanMod] = [];
        if (!permMap[cleanMod].includes(cleanAct)) permMap[cleanMod].push(cleanAct);
      }
    }
  }
  return Object.entries(permMap).map(([module, action]) => ({ module, action }));
};

export const formatActionLabel = (action: string): string => {
  const a = String(action || '').toLowerCase().trim();
  if (a === 'view' || a === 'read') return 'View';
  if (a === 'create') return 'Create';
  if (a === 'updated' || a === 'update' || a === 'edit') return 'Edit';
  if (a === 'delete') return 'Delete';
  if (a === 'manage') return 'Manage';
  return a.toUpperCase();
};

function buildRolesQueryString(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, val]) => val !== undefined && val !== null && String(val).trim() !== '',
  );
  if (entries.length === 0) return '';
  return entries
    .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(val).trim())}`)
    .join('&');
}

export const rolesService = {
  getRoles: async (params?: {
    search?: string;
    status?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: RoleItem[]; total: number }> => {
    const qs = buildRolesQueryString({
      search: params?.search,
      status: params?.status && params.status !== 'All' ? params.status : undefined,
      sort: params?.sort,
      page: params?.page,
      limit: params?.limit,
    });
    const res = await request<any>(`/roles${qs ? `?${qs}` : ''}`);
    const payload = res?.items !== undefined ? res : res?.data || res || {};

    const items: RoleItem[] = Array.isArray(payload.items)
      ? payload.items
      : Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
      ? payload.data
      : [];

    const total =
      typeof payload.total === 'number'
        ? payload.total
        : typeof res?.total === 'number'
        ? res.total
        : items.length;

    return { items, total };
  },

  getRoleStats: async (): Promise<RoleStats> => {
    const res = await request<any>('/roles/stats');
    const data = res?.data || res || {};
    return {
      totalRoles: data.totalRoles ?? 0,
      activeRoles: data.activeRoles ?? 0,
      inactiveRoles: data.inactiveRoles ?? 0,
      totalPermissions: data.totalPermissions ?? 0,
    };
  },

  getRoleById: async (id: string): Promise<RoleItem> => {
    const res = await request<any>(`/roles/${id}`);
    return res?.data || res;
  },

  createRole: async (payload: {
    name: string;
    description?: string;
    status?: 'ACTIVE' | 'INACTIVE';
    permissions?: RolePermissionItem[];
  }): Promise<RoleItem> => {
    const res = await request<any>('/roles', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res?.data || res;
  },

  updateRole: async (
    id: string,
    payload: {
      name?: string;
      description?: string;
      status?: 'ACTIVE' | 'INACTIVE';
      permissions?: RolePermissionItem[];
    }
  ): Promise<RoleItem> => {
    const res = await request<any>(`/roles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res?.data || res;
  },

  updateRoleStatus: async (
    id: string,
    status: 'ACTIVE' | 'INACTIVE'
  ): Promise<RoleItem> => {
    const res = await request<any>(`/roles/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return res?.data || res;
  },

  duplicateRole: async (
    id: string,
    payload: { name: string; description?: string }
  ): Promise<RoleItem> => {
    const res = await request<any>(`/roles/${id}/duplicate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res?.data || res;
  },

  deleteRole: async (id: string): Promise<{ deleted: boolean }> => {
    const res = await request<any>(`/roles/${id}`, { method: 'DELETE' });
    return res?.data || res;
  },
};
