import { request } from './client';

export interface ActivityLogActor {
  _id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: string;
}

export interface ActivityLogItem {
  _id: string;
  actorId?: ActivityLogActor | null;
  actorName?: string;
  actorType?: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  before?: Record<string, any>;
  after?: Record<string, any>;
  metadata?: Record<string, any>;
  ipAddress?: string;
  version?: string;
  createdAt: string;
}

export interface ActivityLogFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  clientId?: string;
  actorId?: string;
  entityType?: string;
  entityId?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
}

function buildQueryString(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, val]) => val !== undefined && val !== null && String(val).trim() !== '',
  );
  if (entries.length === 0) return '';
  return entries
    .map(([key, val]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(val).trim())}`)
    .join('&');
}

export const activityLogsService = {
  /**
   * Fetch paginated activity & audit logs
   * GET /activity-logs
   */
  getActivityLogs: async (
    params: ActivityLogFilterParams = {}
  ): Promise<{ items: ActivityLogItem[]; total: number; page: number; limit: number }> => {
    const qs = buildQueryString({
      page: params.page,
      limit: params.limit,
      search: params.search,
      clientId: params.clientId,
      actorId: params.actorId,
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      startDate: params.startDate,
      endDate: params.endDate,
    });
    const res = await request<any>(`/activity-logs${qs ? `?${qs}` : ''}`);
    const payload = res?.items !== undefined ? res : res?.data || res || {};

    const items: ActivityLogItem[] = Array.isArray(payload.items)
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

    return {
      items,
      total,
      page: payload.page ?? params.page ?? 1,
      limit: payload.limit ?? params.limit ?? 20,
    };
  },
};
