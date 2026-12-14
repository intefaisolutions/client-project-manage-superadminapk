import { request } from './client';
import type {
  AgencyItem,
  AgencyListResponse,
  AgencyListParams,
  CreateAgencyDto,
  UpdateAgencyDto,
  RawAgencyUser,
} from '../types/agency.types';

// ─── Helper: map raw API user → AgencyItem ────────────────────────────────────
const mapToAgencyItem = (u: RawAgencyUser): AgencyItem => ({
  id: u._id || u.id || '',
  _id: u._id || u.id,
  firstName: u.firstName || '',
  lastName: u.lastName || '',
  email: u.email || '',
  phone: u.phone,
  role: u.role || 'AGENCY',
  status: u.status || 'ACTIVE',
  totalTeamMembers: u.teamMembersCount || 0,
  totalClients: (u.assignedClients || []).length,
  totalProjects: u.projectsCount || 0,
  createdAt: u.createdAt,
  joinedAt: u.createdAt
    ? new Date(u.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'Recent',
});

// ─── Helper: build query string ───────────────────────────────────────────────
const buildQuery = (params: Record<string, any>): string => {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return qs ? `?${qs}` : '';
};

// ─── Agency Service ───────────────────────────────────────────────────────────
export const agencyService = {
  /**
   * GET /users?role=AGENCY&page=&limit=&search=&status=
   * Returns paginated agency list + total count.
   */
  getAgencies: async (
    params: Omit<AgencyListParams, 'role'> & { search?: string; status?: string }
  ): Promise<{ items: AgencyItem[]; total: number }> => {
    const query = buildQuery({ ...params, role: 'AGENCY' });
    const res = await request<AgencyListResponse>(`/users${query}`);

    // Normalize across possible response shapes
    const payload = (res as any)?.data || res;
    const rawItems: RawAgencyUser[] =
      payload?.users || payload?.data || payload?.items || [];
    const total: number = payload?.total ?? payload?.count ?? rawItems.length;

    return {
      items: rawItems.map(mapToAgencyItem),
      total,
    };
  },

  /**
   * GET /users/:id
   */
  getAgencyById: async (id: string): Promise<AgencyItem> => {
    const res = await request<any>(`/users/${id}`);
    const payload = res?.data || res;
    return mapToAgencyItem(payload);
  },

  /**
   * POST /users  — always injects role: 'AGENCY'
   */
  createAgency: async (dto: CreateAgencyDto): Promise<AgencyItem> => {
    const res = await request<any>('/users', {
      method: 'POST',
      body: JSON.stringify({ ...dto, role: 'AGENCY' }),
    });
    return mapToAgencyItem(res?.data || res);
  },

  /**
   * PATCH /users/:id
   */
  updateAgency: async (id: string, dto: UpdateAgencyDto): Promise<AgencyItem> => {
    const res = await request<any>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    });
    return mapToAgencyItem(res?.data || res);
  },

  /**
   * PATCH /users/:id/status  — dedicated status toggle endpoint
   */
  updateAgencyStatus: async (
    id: string,
    status: 'ACTIVE' | 'INACTIVE'
  ): Promise<AgencyItem> => {
    const res = await request<any>(`/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return mapToAgencyItem(res?.data || res);
  },

  /**
   * DELETE /users/:id
   */
  deleteAgency: async (id: string): Promise<void> => {
    await request<void>(`/users/${id}`, { method: 'DELETE' });
  },
};
