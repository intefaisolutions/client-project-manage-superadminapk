import { request } from './client';

export interface Deliverable {
  _id?: string;
  name: string;
  description?: string;
  quantity?: number;
  unit?: string;
  included?: boolean;
}

export interface ServiceMaster {
  _id?: string;
  name: string;
  agencyId?: string;
  categoryId?: string;
  categoryDoc?: { _id: string; name: string; status?: string };
  category?: string;
  categoryNameSnapshot?: string;
  shortDescription: string;
  detailedDescription?: string;
  status: 'Active' | 'Inactive';
  defaultPrice: number;
  pricingType: 'Fixed Price' | 'Per Hour' | 'Per Unit' | 'Custom';
  billingCycle: 'One Time' | 'Monthly' | 'Quarterly' | 'Half Yearly' | 'Yearly';
  minimumQuantity?: number;
  maximumQuantity?: number;
  taxApplicable?: boolean;
  taxRate?: number;
  deliverables?: Deliverable[];
  internalNotes?: string;
  tags?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export type ServiceCategoryStatus = 'ACTIVE' | 'INACTIVE';

export interface ServiceCategoryData {
  _id: string;
  name: string;
  shortDescription?: string;
  description?: string;
  status: ServiceCategoryStatus;
  sortOrder?: number;
  agencyId?: string;
  servicesCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceCategoryListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  totalCategories?: number;
  activeCategories?: number;
  totalLinkedServices?: number;
}

export interface PaginatedServicesResponse {
  items: ServiceMaster[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedServiceCategoriesResponse {
  items: ServiceCategoryData[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  meta?: ServiceCategoryListMeta;
}

export interface CreateServiceCategoryPayload {
  name: string;
  shortDescription?: string;
  description?: string;
  status?: ServiceCategoryStatus;
  sortOrder?: number;
}

function buildQueryString(
  params?: Record<string, string | number | boolean | undefined>,
): string {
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

export function formatINR(amount?: number): string {
  const num = typeof amount === 'number' && !Number.isNaN(amount) ? amount : 0;
  try {
    return `₹${num.toLocaleString('en-IN')}`;
  } catch {
    return `₹${num}`;
  }
}

export const servicesCatalogService = {
  // ─── Services Master ──────────────────────────────────────────────────────
  async getServices(params?: {
    search?: string;
    category?: string;
    categoryId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedServicesResponse> {
    const qs = buildQueryString({
      search: params?.search ? params.search.trim() : undefined,
      category: params?.category || undefined,
      categoryId: params?.categoryId || undefined,
      status: params?.status && params.status !== 'All' ? params.status : undefined,
      page: params?.page,
      limit: params?.limit,
    });

    const raw = await request<any>(`/services${qs}`);
    const payload = unwrap<any>(raw);

    if (payload && Array.isArray(payload.items)) {
      const total = typeof payload.total === 'number' ? payload.total : payload.items.length;
      const limit = payload.limit ?? params?.limit ?? 10;
      return {
        items: payload.items,
        total,
        page: payload.page ?? params?.page ?? 1,
        limit,
        totalPages: payload.totalPages ?? Math.max(1, Math.ceil(total / limit)),
      };
    }

    const items: ServiceMaster[] = Array.isArray(payload)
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

  async getServiceById(id: string): Promise<ServiceMaster> {
    const raw = await request<any>(`/services/${id}`);
    return unwrap<ServiceMaster>(raw);
  },

  async createService(payload: Partial<ServiceMaster>): Promise<ServiceMaster> {
    const raw = await request<any>('/services', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return unwrap<ServiceMaster>(raw);
  },

  async updateService(id: string, payload: Partial<ServiceMaster>): Promise<ServiceMaster> {
    const raw = await request<any>(`/services/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return unwrap<ServiceMaster>(raw);
  },

  async updateServiceStatus(
    id: string,
    status: 'Active' | 'Inactive',
  ): Promise<ServiceMaster> {
    const raw = await request<any>(`/services/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return unwrap<ServiceMaster>(raw);
  },

  async deleteService(id: string): Promise<void> {
    await request<any>(`/services/${id}`, {
      method: 'DELETE',
    });
  },

  // ─── Service Categories ───────────────────────────────────────────────────
  async getServiceCategories(params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
    sort?: string;
    all?: boolean;
  }): Promise<PaginatedServiceCategoriesResponse> {
    const qs = buildQueryString({
      status: params?.status && params.status !== 'All' ? params.status : undefined,
      search: params?.search ? params.search.trim() : undefined,
      page: params?.page,
      limit: params?.limit,
      sort: params?.sort,
      all: params?.all ? 'true' : undefined,
    });

    const raw = await request<any>(`/service-categories${qs}`);
    const payload = unwrap<any>(raw);

    if (payload && Array.isArray(payload.items)) {
      const total = typeof payload.total === 'number' ? payload.total : payload.items.length;
      const limit = payload.limit ?? params?.limit ?? 10;
      return {
        items: payload.items,
        total,
        page: payload.page ?? params?.page ?? 1,
        limit,
        totalPages: payload.totalPages ?? Math.max(1, Math.ceil(total / limit)),
        meta: payload.meta || raw?.meta,
      };
    }

    const items: ServiceCategoryData[] = Array.isArray(payload)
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
      meta: payload?.meta || raw?.meta,
    };
  },

  async createServiceCategory(
    payload: CreateServiceCategoryPayload,
  ): Promise<ServiceCategoryData> {
    const raw = await request<any>('/service-categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return unwrap<ServiceCategoryData>(raw);
  },

  async updateServiceCategory(
    id: string,
    payload: Partial<CreateServiceCategoryPayload>,
  ): Promise<ServiceCategoryData> {
    const raw = await request<any>(`/service-categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return unwrap<ServiceCategoryData>(raw);
  },

  async updateServiceCategoryStatus(
    id: string,
    status: ServiceCategoryStatus,
  ): Promise<ServiceCategoryData> {
    const raw = await request<any>(`/service-categories/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return unwrap<ServiceCategoryData>(raw);
  },

  async deleteServiceCategory(id: string): Promise<void> {
    await request<any>(`/service-categories/${id}`, {
      method: 'DELETE',
    });
  },
};
