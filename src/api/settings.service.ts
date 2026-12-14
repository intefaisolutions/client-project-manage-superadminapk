import { request } from './client';

export interface TATSetting {
  id: string;
  taskType: string;
  days: number;
}

export interface StatusConfigItem {
  _id: string;
  agencyId?: string;
  entityType: 'Task' | 'Content' | 'Project' | 'Lead' | string;
  status: string;
  label?: string;
  color?: string;
  order: number;
  isFinal: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpsertStatusConfigPayload {
  entityType: string;
  status: string;
  label?: string;
  color?: string;
  order?: number;
  isFinal?: boolean;
  isActive?: boolean;
}

export interface GeneralSettingsData {
  agencyName?: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  logoUrl?: string;
  gstNumber?: string;
  address?: string;
}

export interface NotificationSettingsData {
  emailAlerts?: {
    taskAssigned?: boolean;
    taskOverdue?: boolean;
    shootScheduled?: boolean;
    clientApproval?: boolean;
  };
  inAppAlerts?: {
    statusChanges?: boolean;
    mentions?: boolean;
    chatMessages?: boolean;
    fileUploads?: boolean;
  };
  frequency?: 'INSTANT' | 'DAILY_DIGEST' | 'OFF';
}

export interface AgencyEmailAccount {
  _id?: string;
  agencyId?: string;
  label?: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  isDefault?: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateEmailAccountPayload {
  label?: string;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  isDefault?: boolean;
  isActive?: boolean;
}

export interface EmailAccountMetrics {
  total: number;
  active: number;
  inactive: number;
  defaultUser: string | null;
}

export interface PaginatedEmailAccountsResponse {
  items: AgencyEmailAccount[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  metrics: EmailAccountMetrics;
}

export interface TestSmtpPayload {
  host?: string;
  port?: number;
  secure?: boolean;
  user?: string;
  pass?: string;
  from?: string;
  testRecipientEmail?: string;
}

export interface TestSmtpResponse {
  success: boolean;
  message: string;
  verified: boolean;
  error?: string;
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

export const settingsService = {
  // ─── General Agency Settings ──────────────────────────────────────────────
  async getGeneralSettings(): Promise<GeneralSettingsData> {
    const raw = await request<any>('/settings/key/general_settings');
    const setting = unwrap<any>(raw);
    return setting?.value || {};
  },

  async updateGeneralSettings(data: GeneralSettingsData): Promise<GeneralSettingsData> {
    const raw = await request<any>('/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        key: 'general_settings',
        value: data,
        group: 'general',
      }),
    });
    const setting = unwrap<any>(raw);
    return setting?.value || data;
  },

  // ─── Status Configurations ────────────────────────────────────────────────
  async getStatusConfigs(entityType?: string): Promise<StatusConfigItem[]> {
    const qs = buildQueryString({ entityType });
    const raw = await request<any>(`/settings/statuses${qs}`);
    const data = unwrap<any>(raw);
    return Array.isArray(data) ? data : [];
  },

  async upsertStatusConfig(
    payload: UpsertStatusConfigPayload,
  ): Promise<StatusConfigItem> {
    const raw = await request<any>('/settings/statuses', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return unwrap<StatusConfigItem>(raw);
  },

  async deleteStatusConfig(id: string): Promise<void> {
    await request<any>(`/settings/statuses/${id}`, {
      method: 'DELETE',
    });
  },

  // ─── TAT Settings ─────────────────────────────────────────────────────────
  async getTATSettings(): Promise<TATSetting[]> {
    const raw = await request<any>('/settings/key/tat_settings');
    const setting = unwrap<any>(raw);
    return Array.isArray(setting?.value) ? setting.value : [];
  },

  async updateTATSettings(settings: TATSetting[]): Promise<TATSetting[]> {
    const raw = await request<any>('/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        key: 'tat_settings',
        value: settings,
        group: 'tat',
      }),
    });
    const setting = unwrap<any>(raw);
    return Array.isArray(setting?.value) ? setting.value : settings;
  },

  // ─── Notification Settings ────────────────────────────────────────────────
  async getNotificationSettings(): Promise<NotificationSettingsData> {
    const raw = await request<any>('/settings/key/notification_settings');
    const setting = unwrap<any>(raw);
    return setting?.value || {};
  },

  async updateNotificationSettings(
    data: NotificationSettingsData,
  ): Promise<NotificationSettingsData> {
    const raw = await request<any>('/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        key: 'notification_settings',
        value: data,
        group: 'notifications',
      }),
    });
    const setting = unwrap<any>(raw);
    return setting?.value || data;
  },

  // ─── Email / SMTP Accounts ────────────────────────────────────────────────
  async getEmailAccounts(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }): Promise<PaginatedEmailAccountsResponse> {
    const qs = buildQueryString({
      page: params?.page,
      limit: params?.limit,
      search: params?.search ? params.search.trim() : undefined,
      status: params?.status && params.status !== 'All' ? params.status : undefined,
    });

    const raw = await request<any>(`/settings/email${qs}`);
    const data = unwrap<any>(raw);

    if (Array.isArray(data)) {
      return {
        items: data,
        total: data.length,
        page: 1,
        limit: data.length || 10,
        totalPages: 1,
        metrics: {
          total: data.length,
          active: data.filter((a) => a.isActive).length,
          inactive: data.filter((a) => !a.isActive).length,
          defaultUser: data.find((a) => a.isDefault)?.user || data[0]?.user || null,
        },
      };
    }

    return (
      data || {
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        metrics: { total: 0, active: 0, inactive: 0, defaultUser: null },
      }
    );
  },

  async createEmailAccount(
    payload: CreateEmailAccountPayload,
  ): Promise<AgencyEmailAccount> {
    const raw = await request<any>('/settings/email', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return unwrap<AgencyEmailAccount>(raw);
  },

  async updateEmailAccount(
    id: string,
    payload: Partial<CreateEmailAccountPayload>,
  ): Promise<AgencyEmailAccount> {
    const raw = await request<any>(`/settings/email/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return unwrap<AgencyEmailAccount>(raw);
  },

  async deleteEmailAccount(id: string): Promise<void> {
    await request<any>(`/settings/email/${id}`, {
      method: 'DELETE',
    });
  },

  async setDefaultEmailAccount(id: string): Promise<AgencyEmailAccount> {
    const raw = await request<any>(`/settings/email/${id}/default`, {
      method: 'PATCH',
    });
    return unwrap<AgencyEmailAccount>(raw);
  },

  async toggleEmailAccountActive(id: string): Promise<AgencyEmailAccount> {
    const raw = await request<any>(`/settings/email/${id}/toggle`, {
      method: 'PATCH',
    });
    return unwrap<AgencyEmailAccount>(raw);
  },

  async testEmailSettings(payload: TestSmtpPayload): Promise<TestSmtpResponse> {
    const raw = await request<any>('/settings/email/test', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return unwrap<TestSmtpResponse>(raw);
  },
};
