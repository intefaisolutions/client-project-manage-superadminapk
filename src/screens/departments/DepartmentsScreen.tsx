import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import {
  CreateDepartmentPayload,
  DepartmentItem,
  departmentsService,
  DepartmentStats,
} from '../../api/departments.service';
import { AppIcon } from '../../components/AppIcon';
import { SuperAdminDrawer } from '../../components/drawer/SuperAdminDrawer';
import { SHADOWS } from '../../constants/theme';

const STATUS_TABS = ['All', 'ACTIVE', 'INACTIVE'] as const;
const SORT_OPTIONS = ['default', 'name', 'recentlyUpdated'] as const;

function formatRelativeTime(dateInput?: string): string {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export default function DepartmentsScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [stats, setStats] = useState<DepartmentStats>({
    totalDepartments: 0,
    activeDepartments: 0,
    inactiveDepartments: 0,
    totalTeamMembers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Filters & Pagination
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_TABS)[number]>('All');
  const [sortBy, setSortBy] = useState<(typeof SORT_OPTIONS)[number]>('default');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  // Details Bottom Sheet Modal
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<DepartmentItem | null>(null);

  // Create / Edit Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<DepartmentItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formSortOrder, setFormSortOrder] = useState('0');
  const [formStatus, setFormStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Debounce search query by 350ms
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (banner) {
      const t = setTimeout(() => setBanner(null), 4000);
      return () => clearTimeout(t);
    }
  }, [banner]);

  // Android Back Button Handling
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isFormOpen) {
        if (!formSubmitting) setIsFormOpen(false);
        return true;
      }
      if (isDetailOpen) {
        setIsDetailOpen(false);
        return true;
      }
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isFormOpen, formSubmitting, isDetailOpen, isDrawerOpen]);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const [deptRes, statsRes] = await Promise.all([
          departmentsService.getDepartments({
            page,
            limit,
            search: debouncedSearch.trim() || undefined,
            status: statusFilter !== 'All' ? statusFilter : undefined,
            sort: sortBy !== 'default' ? sortBy : undefined,
          }),
          departmentsService.getDepartmentStats(),
        ]);

        setDepartments(deptRes.items || []);
        setTotal(deptRes.total || 0);
        setStats(statsRes);
      } catch (err: any) {
        const msg = err?.message || 'Failed to load departments data.';
        setError(msg);
        setBanner({ text: msg, type: 'error' });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, limit, debouncedSearch, statusFilter, sortBy],
  );

  useEffect(() => {
    if (isFocused) {
      loadData();
    }
  }, [isFocused, loadData]);

  const handleOpenCreate = () => {
    setEditingDepartment(null);
    setFormName('');
    setFormDescription('');
    setFormSortOrder('0');
    setFormStatus('ACTIVE');
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (dept: DepartmentItem) => {
    setIsDetailOpen(false);
    setEditingDepartment(dept);
    setFormName(dept.name || '');
    setFormDescription(dept.description || '');
    setFormSortOrder(String(dept.sortOrder ?? 0));
    setFormStatus(dept.status || 'ACTIVE');
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleSaveDepartment = async () => {
    const trimmedName = formName.trim();
    if (!trimmedName) {
      setFormError('Department Name is required.');
      return;
    }

    const parsedOrder = parseInt(formSortOrder, 10);
    const payload: CreateDepartmentPayload = {
      name: trimmedName,
      description: formDescription.trim() || undefined,
      status: formStatus,
      sortOrder: Number.isNaN(parsedOrder) || parsedOrder < 0 ? 0 : parsedOrder,
    };

    setFormSubmitting(true);
    setFormError(null);

    try {
      if (editingDepartment) {
        await departmentsService.updateDepartment(editingDepartment._id, payload);
        setBanner({
          text: `Department "${trimmedName}" updated successfully.`,
          type: 'success',
        });
      } else {
        await departmentsService.createDepartment(payload);
        setBanner({
          text: `Department "${trimmedName}" created successfully.`,
          type: 'success',
        });
      }
      setIsFormOpen(false);
      setEditingDepartment(null);
      await loadData();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to save department. Please try again.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleViewDetails = async (dept: DepartmentItem) => {
    setSelectedDepartment(dept);
    setIsDetailOpen(true);
    setDetailLoading(true);
    try {
      const full = await departmentsService.getDepartmentById(dept._id);
      setSelectedDepartment(full);
    } catch (err: any) {
      setBanner({
        text: err?.message || 'Failed to load department details.',
        type: 'error',
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = (dept: DepartmentItem) => {
    const nextStatus: 'ACTIVE' | 'INACTIVE' = dept.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const actionLabel = nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate';

    Alert.alert(
      `${actionLabel} Department`,
      `Are you sure you want to ${actionLabel.toLowerCase()} "${dept.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: actionLabel,
          style: nextStatus === 'INACTIVE' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await departmentsService.updateDepartmentStatus(dept._id, nextStatus);
              setBanner({
                text: `Department "${dept.name}" is now ${nextStatus.toLowerCase()}.`,
                type: 'success',
              });
              if (selectedDepartment?._id === dept._id) {
                setSelectedDepartment((prev) => (prev ? { ...prev, status: nextStatus } : null));
              }
              await loadData();
            } catch (err: any) {
              setBanner({
                text: err?.message || 'Failed to update department status.',
                type: 'error',
              });
            }
          },
        },
      ],
    );
  };

  const handleDeleteDepartment = (dept: DepartmentItem) => {
    // Business Rule: Blocked if assigned to team members
    if (dept.memberCount && dept.memberCount > 0) {
      Alert.alert(
        'Cannot Delete Department',
        `This department is currently assigned to ${dept.memberCount} team member(s). Reassign those members before deleting "${dept.name}".`,
        [{ text: 'Understood', style: 'default' }],
      );
      return;
    }

    Alert.alert(
      'Delete Department',
      `Are you sure you want to permanently delete "${dept.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await departmentsService.deleteDepartment(dept._id);
              setBanner({
                text: `Department "${dept.name}" deleted successfully.`,
                type: 'success',
              });
              if (selectedDepartment?._id === dept._id) {
                setIsDetailOpen(false);
                setSelectedDepartment(null);
              }
              await loadData();
            } catch (err: any) {
              setBanner({
                text: err?.message || 'Failed to delete department.',
                type: 'error',
              });
            }
          },
        },
      ],
    );
  };

  const cycleSort = () => {
    const nextIdx = (SORT_OPTIONS.indexOf(sortBy) + 1) % SORT_OPTIONS.length;
    setSortBy(SORT_OPTIONS[nextIdx]);
    setPage(1);
  };

  const sortLabel = useMemo(() => {
    if (sortBy === 'name') return 'A-Z';
    if (sortBy === 'recentlyUpdated') return 'Recent';
    return 'Order';
  }, [sortBy]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const renderHeader = () => (
    <View style={styles.listHeader}>
      {/* Metric Summary Cards */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <View style={styles.statTopRow}>
            <Text style={styles.statLabel}>TOTAL</Text>
            <AppIcon name="layers" size={14} color="#64748B" />
          </View>
          <Text style={styles.statValue}>{stats.totalDepartments ?? total}</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statTopRow}>
            <Text style={[styles.statLabel, { color: '#059669' }]}>ACTIVE</Text>
            <AppIcon name="check" size={14} color="#10B981" />
          </View>
          <Text style={[styles.statValue, { color: '#059669' }]}>{stats.activeDepartments}</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statTopRow}>
            <Text style={styles.statLabel}>INACTIVE</Text>
            <AppIcon name="close" size={14} color="#94A3B8" />
          </View>
          <Text style={[styles.statValue, { color: '#64748B' }]}>{stats.inactiveDepartments}</Text>
        </View>
      </View>

      {/* Search & Sort Row */}
      <View style={styles.searchSortRow}>
        <View style={styles.searchBox}>
          <AppIcon name="search" size={16} color="#94A3B8" />
          <TextInput
            value={searchInput}
            onChangeText={setSearchInput}
            placeholder="Search departments..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
            returnKeyType="search"
          />
          {searchInput.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchInput('')}
              style={styles.clearBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <AppIcon name="close" size={14} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={styles.sortBtn}
          onPress={cycleSort}
          activeOpacity={0.75}>
          <AppIcon name="filter" size={15} color="#475569" />
          <Text style={styles.sortBtnText}>{sortLabel}</Text>
        </TouchableOpacity>
      </View>

      {/* Status Filter Tabs */}
      <View style={styles.tabsRow}>
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.tabPill, active && styles.tabPillActive]}
              onPress={() => {
                setStatusFilter(tab);
                setPage(1);
              }}
              activeOpacity={0.75}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab === 'All' ? 'All' : tab === 'ACTIVE' ? 'Active' : 'Inactive'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderDepartmentCard = ({ item }: { item: DepartmentItem }) => {
    const isActive = item.status === 'ACTIVE';
    const initials = (item.name || 'DP').slice(0, 2).toUpperCase();

    return (
      <TouchableOpacity
        style={[styles.card, SHADOWS.sm]}
        onPress={() => handleViewDetails(item)}
        activeOpacity={0.82}>
        <View style={styles.cardTop}>
          <View style={styles.cardTitleWrap}>
            <View style={styles.avatarBadge}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.cardTitleTextWrap}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.cardMeta} numberOfLines={1}>
                Order #{item.sortOrder ?? 0} • Updated {formatRelativeTime(item.updatedAt || item.createdAt)}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBadge,
              isActive ? styles.statusActive : styles.statusInactive,
            ]}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isActive ? '#10B981' : '#EF4444' },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: isActive ? '#047857' : '#B91C1C' },
              ]}>
              {isActive ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>

        <Text style={styles.cardDesc} numberOfLines={2}>
          {item.description?.trim() ? item.description : 'No description provided.'}
        </Text>

        {typeof item.memberCount === 'number' && (
          <View style={styles.memberBadgeRow}>
            <View style={styles.memberPill}>
              <AppIcon name="users" size={13} color="#4F46E5" />
              <Text style={styles.memberPillText}>
                {item.memberCount} {item.memberCount === 1 ? 'member' : 'members'}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.cardDivider} />

        {/* Action Row (min 44dp touch targets) */}
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleViewDetails(item)}
            activeOpacity={0.7}>
            <AppIcon name="eye" size={15} color="#475569" />
            <Text style={styles.actionText}>Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleOpenEdit(item)}
            activeOpacity={0.7}>
            <AppIcon name="edit" size={15} color="#4F46E5" />
            <Text style={[styles.actionText, { color: '#4F46E5' }]}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleToggleStatus(item)}
            activeOpacity={0.7}>
            <AppIcon
              name="power"
              size={15}
              color={isActive ? '#D97706' : '#059669'}
            />
            <Text
              style={[
                styles.actionText,
                { color: isActive ? '#D97706' : '#059669' },
              ]}>
              {isActive ? 'Disable' : 'Enable'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleDeleteDepartment(item)}
            activeOpacity={0.7}>
            <AppIcon name="trash" size={15} color="#DC2626" />
            <Text style={[styles.actionText, { color: '#DC2626' }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyOrError = () => {
    if (loading) {
      return (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.stateTitle}>Loading departments...</Text>
          <Text style={styles.stateSubtitle}>
            Syncing organizational structure and active headcounts
          </Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centerState}>
          <View style={styles.errorIconCircle}>
            <AppIcon name="alert" size={26} color="#EF4444" />
          </View>
          <Text style={styles.stateTitle}>Unable to Load Departments</Text>
          <Text style={styles.stateSubtitle}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => loadData()}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    const hasFilters = Boolean(searchInput.trim()) || statusFilter !== 'All';
    return (
      <View style={styles.centerState}>
        <View style={styles.emptyIconCircle}>
          <AppIcon name="layers" size={28} color="#94A3B8" />
        </View>
        <Text style={styles.stateTitle}>No departments found</Text>
        <Text style={styles.stateSubtitle}>
          {hasFilters
            ? 'No departments match your current filter criteria.'
            : 'Get started by creating your first agency department.'}
        </Text>
        {!hasFilters && (
          <TouchableOpacity style={styles.emptyCreateBtn} onPress={handleOpenCreate}>
            <AppIcon name="plus" size={16} color="#FFFFFF" />
            <Text style={styles.emptyCreateBtnText}>Create Department</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Navigation Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setIsDrawerOpen(true)}
          activeOpacity={0.7}>
          <AppIcon name="menu" size={22} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle} numberOfLines={1}>
            Departments Master
          </Text>
          <Text style={styles.topSubtitle} numberOfLines={1}>
            Global department templates & team units
          </Text>
        </View>

        <TouchableOpacity
          style={styles.createBtn}
          onPress={handleOpenCreate}
          activeOpacity={0.8}>
          <AppIcon name="plus" size={16} color="#FFFFFF" />
          <Text style={styles.createBtnText}>Create</Text>
        </TouchableOpacity>
      </View>

      {/* Feedback Banner */}
      {banner && (
        <View
          style={[
            styles.banner,
            banner.type === 'success' ? styles.bannerSuccess : styles.bannerError,
          ]}>
          <AppIcon
            name={banner.type === 'success' ? 'check' : 'alert'}
            size={16}
            color={banner.type === 'success' ? '#047857' : '#B91C1C'}
          />
          <Text
            style={[
              styles.bannerText,
              { color: banner.type === 'success' ? '#065F46' : '#991B1B' },
            ]}>
            {banner.text}
          </Text>
        </View>
      )}

      {/* Main List */}
      <FlatList
        data={loading || error ? [] : departments}
        keyExtractor={(item) => item._id}
        renderItem={renderDepartmentCard}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyOrError}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 12 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            colors={['#4F46E5']}
            tintColor="#4F46E5"
          />
        }
        ListFooterComponent={
          !loading && !error && total > limit ? (
            <View style={styles.paginationBar}>
              <TouchableOpacity
                style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                disabled={page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}>
                <Text style={styles.pageBtnText}>Previous</Text>
              </TouchableOpacity>

              <Text style={styles.pageInfo}>
                Page {page} of {totalPages}
              </Text>

              <TouchableOpacity
                style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
                disabled={page >= totalPages}
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}>
                <Text style={styles.pageBtnText}>Next</Text>
              </TouchableOpacity>
            </View>
          ) : undefined
        }
      />

      {/* ─── Details Bottom Sheet Modal ───────────────────────────────────── */}
      <Modal
        visible={isDetailOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsDetailOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={() => setIsDetailOpen(false)}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>

          <View
            style={[
              styles.sheetContainer,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}>
            <View style={styles.sheetHandle} />

            {/* Sheet Header */}
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                <View style={styles.sheetIconBox}>
                  <AppIcon name="layers" size={20} color="#4F46E5" />
                </View>
                <View style={styles.sheetTitleTextWrap}>
                  <Text style={styles.sheetTitle} numberOfLines={1}>
                    {selectedDepartment?.name || 'Department Details'}
                  </Text>
                  <Text style={styles.sheetSub}>
                    Created{' '}
                    {selectedDepartment?.createdAt
                      ? new Date(selectedDepartment.createdAt).toLocaleDateString()
                      : '—'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsDetailOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody} showsVerticalScrollIndicator={false}>
              {/* Metadata Card */}
              <View style={styles.detailMetaCard}>
                <View style={styles.detailMetaRow}>
                  <Text style={styles.detailMetaLabel}>Status</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      selectedDepartment?.status === 'ACTIVE'
                        ? styles.statusActive
                        : styles.statusInactive,
                    ]}>
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color:
                            selectedDepartment?.status === 'ACTIVE' ? '#047857' : '#B91C1C',
                        },
                      ]}>
                      {selectedDepartment?.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailMetaRow}>
                  <Text style={styles.detailMetaLabel}>Display Order</Text>
                  <Text style={styles.detailMetaValue}>
                    #{selectedDepartment?.sortOrder ?? 0}
                  </Text>
                </View>

                {selectedDepartment?.description ? (
                  <View style={styles.detailDescBlock}>
                    <Text style={styles.detailMetaLabel}>Description</Text>
                    <Text style={styles.detailDescText}>
                      {selectedDepartment.description}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Assigned Team Members */}
              <View style={styles.membersSection}>
                <View style={styles.membersHeader}>
                  <View style={styles.membersTitleRow}>
                    <AppIcon name="users" size={16} color="#4F46E5" />
                    <Text style={styles.membersTitle}>Assigned Team Members</Text>
                  </View>
                  <View style={styles.membersCountPill}>
                    <Text style={styles.membersCountText}>
                      {(selectedDepartment?.teamMembers || []).length}
                    </Text>
                  </View>
                </View>

                {detailLoading ? (
                  <View style={styles.detailLoader}>
                    <ActivityIndicator size="small" color="#4F46E5" />
                    <Text style={styles.detailLoaderText}>Loading members...</Text>
                  </View>
                ) : !selectedDepartment?.teamMembers ||
                  selectedDepartment.teamMembers.length === 0 ? (
                  <View style={styles.emptyMembersBox}>
                    <AppIcon name="users" size={24} color="#CBD5E1" />
                    <Text style={styles.emptyMembersTitle}>No team members assigned</Text>
                    <Text style={styles.emptyMembersSub}>
                      Assign this department when creating or editing a team member.
                    </Text>
                  </View>
                ) : (
                  selectedDepartment.teamMembers.map((member) => {
                    const fullName =
                      `${member.firstName || ''} ${member.lastName || ''}`.trim() ||
                      'Team Member';
                    const initials =
                      `${member.firstName?.[0] || ''}${member.lastName?.[0] || ''}`.toUpperCase() ||
                      'TM';
                    const memberActive = member.status === 'ACTIVE';

                    return (
                      <View key={member._id} style={styles.memberCard}>
                        <View style={styles.memberAvatar}>
                          <Text style={styles.memberAvatarText}>{initials}</Text>
                        </View>
                        <View style={styles.memberInfo}>
                          <Text style={styles.memberName} numberOfLines={1}>
                            {fullName}
                          </Text>
                          <Text style={styles.memberSub} numberOfLines={1}>
                            {(member.designation || member.role || 'Member') +
                              ' • ' +
                              member.email}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.memberStatusPill,
                            memberActive
                              ? styles.memberStatusActive
                              : styles.memberStatusInactive,
                          ]}>
                          <Text
                            style={[
                              styles.memberStatusText,
                              { color: memberActive ? '#047857' : '#475569' },
                            ]}>
                            {member.status || 'Active'}
                          </Text>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            </ScrollView>

            {/* Sheet Footer */}
            {selectedDepartment && (
              <View style={styles.sheetFooter}>
                <TouchableOpacity
                  style={styles.sheetEditBtn}
                  onPress={() => handleOpenEdit(selectedDepartment)}>
                  <AppIcon name="edit" size={16} color="#334155" />
                  <Text style={styles.sheetEditBtnText}>Edit Department</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.sheetToggleBtn,
                    selectedDepartment.status === 'ACTIVE'
                      ? styles.sheetToggleWarn
                      : styles.sheetToggleSuccess,
                  ]}
                  onPress={() => handleToggleStatus(selectedDepartment)}>
                  <AppIcon
                    name="power"
                    size={16}
                    color={selectedDepartment.status === 'ACTIVE' ? '#B45309' : '#047857'}
                  />
                  <Text
                    style={[
                      styles.sheetToggleText,
                      {
                        color:
                          selectedDepartment.status === 'ACTIVE' ? '#B45309' : '#047857',
                      },
                    ]}>
                    {selectedDepartment.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ─── Create / Edit Department Modal ──────────────────────────────── */}
      <Modal
        visible={isFormOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!formSubmitting) setIsFormOpen(false);
        }}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback
            onPress={() => {
              if (!formSubmitting) setIsFormOpen(false);
            }}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>

          <View
            style={[
              styles.sheetContainer,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                <View style={styles.sheetIconBox}>
                  <AppIcon name="layers" size={20} color="#4F46E5" />
                </View>
                <View style={styles.sheetTitleTextWrap}>
                  <Text style={styles.sheetTitle}>
                    {editingDepartment ? 'Edit Department' : 'Create Department'}
                  </Text>
                  <Text style={styles.sheetSub}>
                    {editingDepartment
                      ? 'Update department details and configurations'
                      : 'Define a new functional department for team organization'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.closeBtn}
                disabled={formSubmitting}
                onPress={() => setIsFormOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.sheetBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {formError && (
                <View style={styles.formErrorBox}>
                  <AppIcon name="alert" size={16} color="#DC2626" />
                  <Text style={styles.formErrorText}>{formError}</Text>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  DEPARTMENT NAME <Text style={styles.requiredMark}>*</Text>
                </Text>
                <TextInput
                  value={formName}
                  onChangeText={setFormName}
                  placeholder="Enter department name"
                  placeholderTextColor="#94A3B8"
                  style={styles.textInput}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>DESCRIPTION</Text>
                <TextInput
                  value={formDescription}
                  onChangeText={setFormDescription}
                  placeholder="Brief summary of department responsibilities and scope..."
                  placeholderTextColor="#94A3B8"
                  style={[styles.textInput, styles.textArea]}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.twoColRow}>
                <View style={styles.halfCol}>
                  <Text style={styles.fieldLabel}>DISPLAY ORDER</Text>
                  <TextInput
                    value={formSortOrder}
                    onChangeText={(txt) => setFormSortOrder(txt.replace(/[^0-9]/g, ''))}
                    placeholder="0"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    style={styles.textInput}
                  />
                </View>

                <View style={styles.halfCol}>
                  <Text style={styles.fieldLabel}>STATUS</Text>
                  <View style={styles.statusSwitchRow}>
                    <TouchableOpacity
                      style={[
                        styles.statusOption,
                        formStatus === 'ACTIVE' && styles.statusOptionActive,
                      ]}
                      onPress={() => setFormStatus('ACTIVE')}>
                      <Text
                        style={[
                          styles.statusOptionText,
                          formStatus === 'ACTIVE' && styles.statusOptionTextActive,
                        ]}>
                        Active
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.statusOption,
                        formStatus === 'INACTIVE' && styles.statusOptionInactive,
                      ]}
                      onPress={() => setFormStatus('INACTIVE')}>
                      <Text
                        style={[
                          styles.statusOptionText,
                          formStatus === 'INACTIVE' && styles.statusOptionTextInactive,
                        ]}>
                        Inactive
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                disabled={formSubmitting}
                onPress={() => setIsFormOpen(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.submitBtn, formSubmitting && { opacity: 0.65 }]}
                disabled={formSubmitting}
                onPress={handleSaveDepartment}>
                {formSubmitting && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text style={styles.submitBtnText}>
                  {editingDepartment ? 'Save Changes' : 'Create Department'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Navigation Drawer */}
      <SuperAdminDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="DepartmentsMaster"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 12,
  },
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitleWrap: {
    flex: 1,
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  topSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: 12,
    gap: 6,
  },
  createBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  bannerSuccess: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  bannerError: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  listHeader: {
    marginBottom: 12,
    gap: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
  },
  statTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.6,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 6,
  },
  searchSortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    paddingVertical: 8,
  },
  clearBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
    gap: 6,
  },
  sortBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabPill: {
    paddingHorizontal: 16,
    minHeight: 38,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#4F46E5',
  },
  cardTitleTextWrap: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    gap: 5,
  },
  statusActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  statusInactive: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardDesc: {
    fontSize: 13,
    color: '#475569',
    marginTop: 10,
    lineHeight: 19,
  },
  memberBadgeRow: {
    flexDirection: 'row',
    marginTop: 10,
  },
  memberPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  memberPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4F46E5',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginTop: 12,
    marginBottom: 6,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 8,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  centerState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  errorIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 8,
    textAlign: 'center',
  },
  stateSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
    lineHeight: 19,
  },
  retryBtn: {
    marginTop: 16,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 20,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryBtnText: {
    color: '#4F46E5',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyCreateBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 18,
    minHeight: 44,
    borderRadius: 12,
  },
  emptyCreateBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  paginationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingVertical: 8,
  },
  pageBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 16,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnDisabled: {
    opacity: 0.45,
  },
  pageBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  pageInfo: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    paddingTop: 8,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  sheetTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sheetIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitleTextWrap: {
    flex: 1,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  sheetSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  sheetBody: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  detailMetaCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
  },
  detailMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailMetaLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  detailMetaValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  detailDescBlock: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 10,
    gap: 4,
  },
  detailDescText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 19,
  },
  membersSection: {
    marginTop: 20,
    marginBottom: 16,
  },
  membersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  membersTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  membersTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  membersCountPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  membersCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  detailLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 20,
  },
  detailLoaderText: {
    fontSize: 13,
    color: '#64748B',
  },
  emptyMembersBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  emptyMembersTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    marginTop: 8,
  },
  emptyMembersSub: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 3,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    gap: 10,
  },
  memberAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  memberSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  memberStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  memberStatusActive: {
    backgroundColor: '#ECFDF5',
  },
  memberStatusInactive: {
    backgroundColor: '#F1F5F9',
  },
  memberStatusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  sheetEditBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  sheetEditBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  sheetToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  sheetToggleWarn: {
    borderColor: '#FDE68A',
    backgroundColor: '#FFFBEB',
  },
  sheetToggleSuccess: {
    borderColor: '#A7F3D0',
    backgroundColor: '#ECFDF5',
  },
  sheetToggleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  formErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  formErrorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#B91C1C',
  },
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  requiredMark: {
    color: '#EF4444',
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 46,
  },
  textArea: {
    minHeight: 96,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  halfCol: {
    flex: 1,
  },
  statusSwitchRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 3,
    minHeight: 46,
  },
  statusOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  statusOptionActive: {
    backgroundColor: '#FFFFFF',
  },
  statusOptionInactive: {
    backgroundColor: '#FFFFFF',
  },
  statusOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  statusOptionTextActive: {
    color: '#059669',
    fontWeight: '700',
  },
  statusOptionTextInactive: {
    color: '#DC2626',
    fontWeight: '700',
  },
  cancelBtn: {
    paddingHorizontal: 18,
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  submitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
