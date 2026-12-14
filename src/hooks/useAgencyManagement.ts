import { useState, useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import { agencyService } from '../api/agency.service';
import type {
  AgencyItem,
  CreateAgencyDto,
  UpdateAgencyDto,
  AgencyStatusFilter,
} from '../types/agency.types';

const PAGE_LIMIT = 10;

export const useAgencyManagement = () => {
  // Pagination UI state
  const [currentPage, setCurrentPage] = useState<number>(1);

  // List state
  const [agencies, setAgencies] = useState<AgencyItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchingMore, setFetchingMore] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [total, setTotal] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(true);

  // Filter state
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<AgencyStatusFilter>('All');

  // Modal state
  const [deleteModalVisible, setDeleteModalVisible] = useState<boolean>(false);
  const [selectedAgency, setSelectedAgency] = useState<AgencyItem | null>(null);

  // Pagination ref to avoid stale closures
  const pageRef = useRef<number>(1);

  // ─── Fetch agencies (reset=true for fresh load, false for load-more) ─────────
  const fetchAgencies = useCallback(
    async (reset: boolean = true, overrideSearch?: string, overrideStatus?: AgencyStatusFilter) => {
      const currentSearch = overrideSearch !== undefined ? overrideSearch : search;
      const currentStatus = overrideStatus !== undefined ? overrideStatus : statusFilter;

      if (reset) {
        pageRef.current = 1;
        setCurrentPage(1);
        setLoading(true);
      } else {
        setFetchingMore(true);
      }

      try {
        const params: any = {
          page: pageRef.current,
          limit: PAGE_LIMIT,
        };
        if (currentSearch.trim()) params.search = currentSearch.trim();
        if (currentStatus !== 'All') params.status = currentStatus;

        const result = await agencyService.getAgencies(params);

        if (reset) {
          setAgencies(result.items);
        } else {
          setAgencies(prev => [...prev, ...result.items]);
        }

        setTotal(result.total);
        setHasMore(pageRef.current * PAGE_LIMIT < result.total && result.items.length === PAGE_LIMIT);
      } catch (err: any) {
        Alert.alert('Error', err?.message || 'Failed to load agencies. Please try again.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Retry', onPress: () => fetchAgencies(reset) },
        ]);
      } finally {
        setLoading(false);
        setFetchingMore(false);
      }
    },
    [search, statusFilter]
  );

  // ─── Load more (infinite scroll) ─────────────────────────────────────────────
  const loadMore = useCallback(() => {
    if (!hasMore || fetchingMore || loading) return;
    pageRef.current += 1;
    fetchAgencies(false);
  }, [hasMore, fetchingMore, loading, fetchAgencies]);

  // ─── Page change (pagination UI) ────────────────────────────────────────
  const handlePageChange = (page: number) => {
    pageRef.current = page;
    setCurrentPage(page);
    fetchAgencies(false);
  };

  // ─── Search handler ───────────────────────────────────────────────────────────
  const handleSearchChange = (query: string) => {
    setSearch(query);
    fetchAgencies(true, query, statusFilter);
  };

  // ─── Status filter handler ────────────────────────────────────────────────────
  const handleStatusFilterChange = (status: AgencyStatusFilter) => {
    setStatusFilter(status);
    fetchAgencies(true, search, status);
  };

  // ─── Get agency by ID (for edit form prefill) ─────────────────────────────────
  const getAgencyById = async (id: string): Promise<AgencyItem | null> => {
    try {
      return await agencyService.getAgencyById(id);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to load agency details.');
      return null;
    }
  };

  // ─── Create agency ────────────────────────────────────────────────────────────
  const createAgency = async (dto: CreateAgencyDto): Promise<boolean> => {
    setSubmitting(true);
    try {
      await agencyService.createAgency(dto);
      Alert.alert('Success', 'Agency provisioned successfully.');
      return true;
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to provision agency.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Update agency ────────────────────────────────────────────────────────────
  const updateAgency = async (id: string, dto: UpdateAgencyDto): Promise<boolean> => {
    setSubmitting(true);
    try {
      await agencyService.updateAgency(id, dto);
      Alert.alert('Success', 'Agency updated successfully.');
      return true;
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update agency.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Toggle status ────────────────────────────────────────────────────────────
  const toggleAgencyStatus = async (agency: AgencyItem): Promise<void> => {
    const nextStatus = agency.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const label = nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate';

    Alert.alert(`${label} Agency`, `Are you sure you want to ${label.toLowerCase()} "${agency.firstName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: label,
        style: nextStatus === 'INACTIVE' ? 'destructive' : 'default',
        onPress: async () => {
          try {
            await agencyService.updateAgencyStatus(agency.id, nextStatus as 'ACTIVE' | 'INACTIVE');
            setAgencies(prev =>
              prev.map(a => (a.id === agency.id ? { ...a, status: nextStatus } : a))
            );
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to update agency status.');
          }
        },
      },
    ]);
  };

  // ─── Delete agency ────────────────────────────────────────────────────────────
  const deleteAgency = async (id: string): Promise<boolean> => {
    setSubmitting(true);
    try {
      await agencyService.deleteAgency(id);
      setDeleteModalVisible(false);
      setSelectedAgency(null);
      await fetchAgencies(true);
      return true;
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to delete agency.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Modal helpers ────────────────────────────────────────────────────────────
  const openDeleteModal = (agency: AgencyItem) => {
    setSelectedAgency(agency);
    setDeleteModalVisible(true);
  };

  const closeDeleteModal = () => {
    setDeleteModalVisible(false);
    setSelectedAgency(null);
  };

  return {
    // State
    agencies,
    loading,
    fetchingMore,
    submitting,
    total,
    hasMore,
    search,
    statusFilter,
    deleteModalVisible,
    selectedAgency,
    currentPage,
    // Actions
    fetchAgencies,
    loadMore,
    getAgencyById,
    createAgency,
    updateAgency,
    deleteAgency,
    toggleAgencyStatus,
    // Handlers
    handleSearchChange,
    handleStatusFilterChange,
    handlePageChange,
    // Modal helpers
    openDeleteModal,
    closeDeleteModal,
  };
};
