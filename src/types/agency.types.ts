// ─── Agency Types ─────────────────────────────────────────────────────────────
// Agencies are users with role = 'AGENCY'
// firstName  → Agency / Company Name
// lastName   → Owner / Contact Person Name
// email      → Immutable after creation
// ──────────────────────────────────────────────────────────────────────────────

export interface AgencyItem {
  id: string;
  _id?: string;
  firstName: string;       // Agency / Company Name
  lastName: string;        // Owner / Contact Person
  email: string;
  phone?: string;
  role: string;            // always 'AGENCY'
  status: string;          // 'ACTIVE' | 'INACTIVE'
  totalTeamMembers: number;
  totalClients: number;
  totalProjects: number;
  createdAt?: string;
  joinedAt?: string;       // formatted date string
}

export interface CreateAgencyDto {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  status: string;
}

export interface UpdateAgencyDto {
  firstName?: string;
  lastName?: string;
  phone?: string;
  status?: string;
  password?: string;
  // Note: email is NOT sent on update — immutable
}

export interface AgencyListResponse {
  data?: {
    users?: RawAgencyUser[];
    data?: RawAgencyUser[];
    items?: RawAgencyUser[];
    total?: number;
    count?: number;
  };
  users?: RawAgencyUser[];
  total?: number;
  count?: number;
}

export interface RawAgencyUser {
  _id?: string;
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  role?: string;
  status?: string;
  teamMembersCount?: number;
  assignedClients?: string[];
  projectsCount?: number;
  createdAt?: string;
}

export interface AgencyListParams {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  role: 'AGENCY';
}

export type AgencyStatusFilter = 'All' | 'ACTIVE' | 'INACTIVE';
