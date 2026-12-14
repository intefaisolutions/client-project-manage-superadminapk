import { request } from './client';

export interface AssignedMember {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  designation?: string;
  role?: string;
  avatarUrl?: string;
  status?: string;
}

export interface DepartmentItem {
  _id: string;
  name: string;
  description?: string;
  status: 'ACTIVE' | 'INACTIVE';
  sortOrder: number;
  agencyId: string;
  memberCount?: number;
  teamMembers?: AssignedMember[];
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentStats {
  totalDepartments: number;
  activeDepartments: number;
  inactiveDepartments: number;
  totalTeamMembers: number;
}

export interface CreateDepartmentPayload {
  name: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  sortOrder?: number;
}

export interface UpdateDepartmentPayload {
  name?: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  sortOrder?: number;
}

export interface DepartmentQueryParams {
  status?: string;
  search?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedDepartmentsResponse {
  items: DepartmentItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

function buildQueryString(params?: Record<string, string | number | undefined>): string {
  if (!params) return '';
  const entries = Object.entries(params).filter(
    ([, val]) => val !== undefined && val !== null && String(val).trim() !== '',
  );
  if (entries.length === 0) return '';
  const query = entries
    .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(val))}`)
    .join('&');
  return `?${query}`;
}

function unwrap<T>(res: any): T {
  return res?.data !== undefined ? res.data : res;
}

export const departmentsService = {
  async getDepartments(params?: DepartmentQueryParams): Promise<PaginatedDepartmentsResponse> {
    const qs = buildQueryString({
      status:
        params?.status && params.status !== 'ALL' && params.status !== 'All'
          ? params.status
          : undefined,
      search: params?.search ? params.search.trim() : undefined,
      sort: params?.sort,
      page: params?.page,
      limit: params?.limit,
    });

    const raw = await request<any>(`/departments${qs}`);
    const payload = unwrap<any>(raw);

    if (payload && Array.isArray(payload.items)) {
      return {
        items: payload.items,
        total: typeof payload.total === 'number' ? payload.total : payload.items.length,
        page: payload.page ?? params?.page ?? 1,
        limit: payload.limit ?? params?.limit ?? 10,
        totalPages:
          payload.totalPages ??
          Math.max(
            1,
            Math.ceil(
              (typeof payload.total === 'number' ? payload.total : payload.items.length) /
                (payload.limit ?? params?.limit ?? 10),
            ),
          ),
      };
    }

    const items: DepartmentItem[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];
    const total = typeof payload?.total === 'number' ? payload.total : items.length;
    const limit = params?.limit ?? 10;

    return {
      items,
      total,
      page: params?.page ?? 1,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  },

  async getDepartmentStats(): Promise<DepartmentStats> {
    const raw = await request<any>('/departments/stats');
    const data = unwrap<Partial<DepartmentStats>>(raw) || {};
    return {
      totalDepartments: data.totalDepartments ?? 0,
      activeDepartments: data.activeDepartments ?? 0,
      inactiveDepartments: data.inactiveDepartments ?? 0,
      totalTeamMembers: data.totalTeamMembers ?? 0,
    };
  },

  async getDepartmentById(id: string): Promise<DepartmentItem> {
    const raw = await request<any>(`/departments/${id}`);
    return unwrap<DepartmentItem>(raw);
  },

  async createDepartment(payload: CreateDepartmentPayload): Promise<DepartmentItem> {
    const raw = await request<any>('/departments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return unwrap<DepartmentItem>(raw);
  },

  async updateDepartment(id: string, payload: UpdateDepartmentPayload): Promise<DepartmentItem> {
    const raw = await request<any>(`/departments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return unwrap<DepartmentItem>(raw);
  },

  async updateDepartmentStatus(
    id: string,
    status: 'ACTIVE' | 'INACTIVE',
  ): Promise<DepartmentItem> {
    const raw = await request<any>(`/departments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return unwrap<DepartmentItem>(raw);
  },

  async deleteDepartment(id: string): Promise<void> {
    await request<any>(`/departments/${id}`, {
      method: 'DELETE',
    });
  },
};
