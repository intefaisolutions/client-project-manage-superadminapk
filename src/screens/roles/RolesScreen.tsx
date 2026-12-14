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
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import {
  formatActionLabel,
  RoleItem,
  rolesService,
  RoleStats,
} from '../../api/roles.service';
import { AppIcon } from '../../components/AppIcon';
import { SuperAdminDrawer } from '../../components/drawer/SuperAdminDrawer';
import { SHADOWS } from '../../constants/theme';

const STATUS_TABS = ['All', 'ACTIVE', 'INACTIVE'] as const;

export default function RolesScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [stats, setStats] = useState<RoleStats>({
    totalRoles: 0,
    activeRoles: 0,
    inactiveRoles: 0,
    totalPermissions: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [banner, setBanner] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Filters & Pagination
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_TABS)[number]>('All');
  const [sortBy, setSortBy] = useState<'name' | 'recentlyUpdated'>('name');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  // Details Modal
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RoleItem | null>(null);

  // Duplicate Modal
  const [isDupOpen, setIsDupOpen] = useState(false);
  const [dupTarget, setDupTarget] = useState<RoleItem | null>(null);
  const [dupName, setDupName] = useState('');
  const [dupDesc, setDupDesc] = useState('');
  const [dupSubmitting, setDupSubmitting] = useState(false);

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

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isDupOpen) {
        setIsDupOpen(false);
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
  }, [isDupOpen, isDetailOpen, isDrawerOpen]);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const [rolesRes, statsRes] = await Promise.all([
          rolesService.getRoles({
            page,
            limit,
            search: debouncedSearch.trim() || undefined,
            status: statusFilter !== 'All' ? statusFilter : undefined,
            sort: sortBy,
          }),
          rolesService.getRoleStats().catch(() => null),
        ]);

        setRoles(rolesRes.items);
        setTotal(rolesRes.total);
        if (statsRes) {
          setStats(statsRes);
        }
      } catch (err: any) {
        setBanner({ text: err?.message || 'Failed to load roles', type: 'error' });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, limit, debouncedSearch, statusFilter, sortBy]
  );

  useEffect(() => {
    if (isFocused) {
      loadData();
    }
  }, [isFocused, loadData]);

  const handleOpenDetail = async (role: RoleItem) => {
    setSelectedRole(role);
    setIsDetailOpen(true);
    setDetailLoading(true);
    try {
      const full = await rolesService.getRoleById(role._id);
      if (full) setSelectedRole(full);
    } catch {
      // keep summary
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = (role: RoleItem) => {
    const nextStatus = role.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const word = nextStatus === 'ACTIVE' ? 'activate' : 'deactivate';
    Alert.alert(
      `${nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate'} Role`,
      `Are you sure you want to ${word} "${role.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate',
          style: nextStatus === 'INACTIVE' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await rolesService.updateRoleStatus(role._id, nextStatus);
              setBanner({ text: `Role ${word}d successfully.`, type: 'success' });
              loadData();
            } catch (err: any) {
              setBanner({ text: err?.message || 'Failed to update status', type: 'error' });
            }
          },
        },
      ]
    );
  };

  const handleDeleteRole = (role: RoleItem) => {
    if ((role.userCount || 0) > 0) {
      Alert.alert(
        'Cannot Delete Role',
        `This role is currently assigned to ${role.userCount} user(s). Reassign those users before deleting.`
      );
      return;
    }

    Alert.alert(
      'Delete Role',
      `Are you sure you want to permanently delete "${role.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await rolesService.deleteRole(role._id);
              setBanner({ text: 'Role deleted successfully.', type: 'success' });
              loadData();
            } catch (err: any) {
              setBanner({ text: err?.message || 'Failed to delete role', type: 'error' });
            }
          },
        },
      ]
    );
  };

  const handleOpenDuplicate = (role: RoleItem) => {
    setDupTarget(role);
    setDupName(`${role.name} (Copy)`);
    setDupDesc(role.description || '');
    setIsDetailOpen(false);
    setIsDupOpen(true);
  };

  const handleSubmitDuplicate = async () => {
    if (!dupTarget || !dupName.trim()) {
      Alert.alert('Validation', 'Role name is required.');
      return;
    }
    setDupSubmitting(true);
    try {
      await rolesService.duplicateRole(dupTarget._id, {
        name: dupName.trim(),
        description: dupDesc.trim() || undefined,
      });
      setIsDupOpen(false);
      setBanner({ text: 'Role duplicated successfully.', type: 'success' });
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to duplicate role');
    } finally {
      setDupSubmitting(false);
    }
  };

  // Group permissions for detail modal
  const groupedDetailPermissions = useMemo(() => {
    if (!selectedRole?.permissions) return {};
    const map: Record<string, string[]> = {};
    if (Array.isArray(selectedRole.permissions)) {
      for (const item of selectedRole.permissions as any[]) {
        if (item && typeof item === 'object' && item.module) {
          const mod = String(item.module).toUpperCase();
          const acts = Array.isArray(item.action) ? item.action : [item.action];
          map[mod] = acts.filter(Boolean).map((a: string) => formatActionLabel(a));
        } else if (typeof item === 'string' && item.includes('.')) {
          const [mod, act] = item.split('.');
          const m = mod.toUpperCase();
          if (!map[m]) map[m] = [];
          map[m].push(formatActionLabel(act));
        }
      }
    }
    return map;
  }, [selectedRole]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);

  const renderRoleCard = ({ item: role }: { item: RoleItem }) => {
    const isActive = role.status === 'ACTIVE';
    const permsCount =
      role.permissionsCount ??
      (Array.isArray(role.permissions)
        ? role.permissions.reduce(
            (sum, p: any) =>
              sum + (Array.isArray(p?.action) ? p.action.length : 1),
            0
          )
        : 0);

    return (
      <View style={styles.roleCard}>
        <View style={styles.cardTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.roleName}>{role.name}</Text>
            {role.description ? (
              <Text style={styles.roleDesc} numberOfLines={2}>
                {role.description}
              </Text>
            ) : null}
          </View>
          <View
            style={[
              styles.statusPill,
              isActive ? styles.statusActiveBg : styles.statusInactiveBg,
            ]}>
            <Text
              style={[
                styles.statusPillText,
                isActive ? styles.statusActiveText : styles.statusInactiveText,
              ]}>
              {isActive ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaChip}>
            <AppIcon name="users" size={12} color="#64748B" />
            <Text style={styles.metaChipText}>
              {role.userCount || 0} {role.userCount === 1 ? 'user' : 'users'}
            </Text>
          </View>

          <View style={[styles.metaChip, styles.metaChipIndigo]}>
            <AppIcon name="shield" size={12} color="#4F46E5" />
            <Text style={[styles.metaChipText, { color: '#4338CA' }]}>
              {permsCount} permissions
            </Text>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleOpenDetail(role)}>
            <AppIcon name="eye" size={13} color="#475569" />
            <Text style={styles.actionBtnText}>Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { borderColor: '#C7D2FE', backgroundColor: '#EEF2FF' }]}
            onPress={() => navigation.navigate('RoleForm', { roleId: role._id })}>
            <AppIcon name="edit" size={13} color="#4F46E5" />
            <Text style={[styles.actionBtnText, { color: '#4338CA' }]}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              isActive ? styles.warnBtn : styles.successBtn,
            ]}
            onPress={() => handleToggleStatus(role)}>
            <AppIcon
              name={isActive ? 'close' : 'check'}
              size={12}
              color={isActive ? '#B45309' : '#047857'}
            />
            <Text
              style={[
                styles.actionBtnText,
                { color: isActive ? '#B45309' : '#047857' },
              ]}>
              {isActive ? 'Disable' : 'Enable'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={() => handleDeleteRole(role)}>
            <AppIcon name="trash" size={13} color="#DC2626" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="dark-content" />

      <SuperAdminDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="Roles"
      />

      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => setIsDrawerOpen(true)}
            style={styles.menuBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <AppIcon name="menu" size={20} color="#0F172A" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerOverline}>SYSTEM RBAC</Text>
            <Text style={styles.headerTitle}>Roles & Permissions</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.createBtn}
          onPress={() => navigation.navigate('RoleForm', {})}
          activeOpacity={0.85}>
          <AppIcon name="plus" size={13} color="#FFFFFF" />
          <Text style={styles.createBtnText}>Create Role</Text>
        </TouchableOpacity>
      </View>

      {/* Banner */}
      {banner && (
        <View
          style={[
            styles.banner,
            banner.type === 'success' ? styles.bannerSuccess : styles.bannerError,
          ]}>
          <AppIcon
            name={banner.type === 'success' ? 'check' : 'alert'}
            size={14}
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

      {/* List */}
      {loading && !refreshing ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loaderText}>Loading system roles...</Text>
        </View>
      ) : (
        <FlatList
          data={roles}
          keyExtractor={(item) => item._id}
          renderItem={renderRoleCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              colors={['#4F46E5']}
              tintColor="#4F46E5"
            />
          }
          ListHeaderComponent={() => (
            <View style={styles.listHeaderWrap}>
              {/* 3 Stats Cards */}
              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Total Roles</Text>
                  <Text style={styles.statValue}>{stats.totalRoles || total}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Active</Text>
                  <Text style={[styles.statValue, { color: '#047857' }]}>
                    {stats.activeRoles}
                  </Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>Inactive</Text>
                  <Text style={[styles.statValue, { color: '#64748B' }]}>
                    {stats.inactiveRoles}
                  </Text>
                </View>
              </View>

              {/* Search & Filter */}
              <View style={styles.filterBox}>
                <View style={styles.searchBox}>
                  <AppIcon name="search" size={14} color="#94A3B8" />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search roles by name..."
                    placeholderTextColor="#94A3B8"
                    value={searchInput}
                    onChangeText={setSearchInput}
                  />
                  {searchInput.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchInput('')}>
                      <AppIcon name="close" size={13} color="#94A3B8" />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.filterPillsRow}>
                  {STATUS_TABS.map((tab) => {
                    const active = statusFilter === tab;
                    return (
                      <TouchableOpacity
                        key={tab}
                        style={[styles.filterTab, active && styles.filterTabActive]}
                        onPress={() => {
                          setStatusFilter(tab);
                          setPage(1);
                        }}>
                        <Text
                          style={[
                            styles.filterTabText,
                            active && styles.filterTabTextActive,
                          ]}>
                          {tab === 'All' ? 'All' : tab}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}

                  <TouchableOpacity
                    style={styles.sortBtn}
                    onPress={() => {
                      setSortBy((s) => (s === 'name' ? 'recentlyUpdated' : 'name'));
                      setPage(1);
                    }}>
                    <Text style={styles.sortBtnText}>
                      Sort: {sortBy === 'name' ? 'A-Z' : 'Recent'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <AppIcon name="shield" size={32} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No roles found</Text>
              <Text style={styles.emptySubtitle}>
                {searchInput || statusFilter !== 'All'
                  ? 'Try adjusting your search or status filter.'
                  : 'Create your first access role with custom permissions.'}
              </Text>
            </View>
          }
          ListFooterComponent={() =>
            total > 0 ? (
              <View style={styles.paginationBox}>
                <Text style={styles.paginationSummary}>
                  Showing {startIndex} to {endIndex} of {total} roles
                </Text>
                <View style={styles.paginationControls}>
                  <TouchableOpacity
                    style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                    disabled={page <= 1}
                    onPress={() => setPage((p) => Math.max(1, p - 1))}>
                    <Text
                      style={[
                        styles.pageBtnText,
                        page <= 1 && styles.pageBtnTextDisabled,
                      ]}>
                      Prev
                    </Text>
                  </TouchableOpacity>
                  <View style={styles.pageNumBox}>
                    <Text style={styles.pageNumText}>
                      {page} / {totalPages}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
                    disabled={page >= totalPages}
                    onPress={() => setPage((p) => Math.min(totalPages, p + 1))}>
                    <Text
                      style={[
                        styles.pageBtnText,
                        page >= totalPages && styles.pageBtnTextDisabled,
                      ]}>
                      Next
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null
          }
        />
      )}

      {/* ─── Role Details Modal ────────────────────────────────────────────── */}
      <Modal
        visible={isDetailOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsDetailOpen(false)}>
        <View style={styles.modalBackdrop}>
          <TouchableWithoutFeedback onPress={() => setIsDetailOpen(false)}>
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>

          <View style={[styles.detailSheet, { paddingBottom: Math.max(18, insets.bottom + 10) }]}>
            {selectedRole && (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.modalHeaderLeft}>
                    <View style={styles.modalIconWrap}>
                      <AppIcon name="shield" size={16} color="#4F46E5" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle}>{selectedRole.name}</Text>
                      <Text style={styles.modalSubtitle}>
                        Status: {selectedRole.status}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => setIsDetailOpen(false)}>
                    <AppIcon name="close" size={16} color="#64748B" />
                  </TouchableOpacity>
                </View>

                {detailLoading ? (
                  <View style={{ padding: 32, alignItems: 'center' }}>
                    <ActivityIndicator size="small" color="#4F46E5" />
                  </View>
                ) : (
                  <ScrollView
                    style={styles.detailBody}
                    contentContainerStyle={styles.detailBodyContent}>
                    {selectedRole.description ? (
                      <View style={styles.detailBlock}>
                        <Text style={styles.detailLabel}>DESCRIPTION</Text>
                        <Text style={styles.detailText}>{selectedRole.description}</Text>
                      </View>
                    ) : null}

                    {/* Assigned Users */}
                    <View style={styles.detailBlock}>
                      <Text style={styles.detailLabel}>
                        ASSIGNED USERS ({selectedRole.users?.length || 0})
                      </Text>
                      {!selectedRole.users || selectedRole.users.length === 0 ? (
                        <Text style={styles.mutedText}>
                          No users currently assigned to this role.
                        </Text>
                      ) : (
                        selectedRole.users.map((u) => (
                          <View key={u._id} style={styles.userRow}>
                            <Text style={styles.userRowName}>
                              {u.firstName} {u.lastName}
                            </Text>
                            <Text style={styles.userRowEmail}>{u.email}</Text>
                          </View>
                        ))
                      )}
                    </View>

                    {/* Grouped Permissions */}
                    <View style={styles.detailBlock}>
                      <Text style={styles.detailLabel}>PERMISSIONS BREAKDOWN</Text>
                      {Object.keys(groupedDetailPermissions).length === 0 ? (
                        <Text style={styles.mutedText}>No permissions assigned.</Text>
                      ) : (
                        Object.entries(groupedDetailPermissions).map(([mod, acts]) => (
                          <View key={mod} style={styles.permModuleBlock}>
                            <Text style={styles.permModuleTitle}>{mod}</Text>
                            <View style={styles.permBadgesWrap}>
                              {acts.map((a) => (
                                <View key={a} style={styles.permBadge}>
                                  <Text style={styles.permBadgeText}>{a}</Text>
                                </View>
                              ))}
                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  </ScrollView>
                )}

                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={styles.dupBtn}
                    onPress={() => handleOpenDuplicate(selectedRole)}>
                    <Text style={styles.dupBtnText}>Duplicate</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.editModalBtn}
                    onPress={() => {
                      setIsDetailOpen(false);
                      navigation.navigate('RoleForm', { roleId: selectedRole._id });
                    }}>
                    <Text style={styles.editModalBtnText}>Edit Role</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* ─── Duplicate Role Modal ──────────────────────────────────────────── */}
      <Modal
        visible={isDupOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsDupOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}>
          <TouchableWithoutFeedback onPress={() => setIsDupOpen(false)}>
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>

          <View style={[styles.detailSheet, { paddingBottom: Math.max(18, insets.bottom + 10) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Duplicate Role</Text>
              <TouchableOpacity onPress={() => setIsDupOpen(false)}>
                <AppIcon name="close" size={16} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={{ padding: 16, gap: 12 }}>
              <View style={{ gap: 5 }}>
                <Text style={styles.detailLabel}>NEW ROLE NAME *</Text>
                <TextInput
                  style={styles.modalInput}
                  value={dupName}
                  onChangeText={setDupName}
                  placeholder="Enter new role name"
                  placeholderTextColor="#94A3B8"
                />
              </View>
              <View style={{ gap: 5 }}>
                <Text style={styles.detailLabel}>DESCRIPTION</Text>
                <TextInput
                  style={[styles.modalInput, { minHeight: 64 }]}
                  value={dupDesc}
                  onChangeText={setDupDesc}
                  multiline
                  placeholder="Role description..."
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.dupBtn}
                onPress={() => setIsDupOpen(false)}
                disabled={dupSubmitting}>
                <Text style={styles.dupBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.editModalBtn}
                onPress={handleSubmitDuplicate}
                disabled={dupSubmitting}>
                {dupSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.editModalBtnText}>Duplicate</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    ...SHADOWS.sm,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerOverline: { fontSize: 10, fontWeight: '700', color: '#4F46E5', letterSpacing: 0.6 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  createBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  bannerSuccess: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  bannerError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  bannerText: { fontSize: 12, fontWeight: '600', flex: 1 },

  loaderBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loaderText: { fontSize: 12.5, color: '#64748B' },
  listContent: { padding: 14, gap: 10, paddingBottom: 32 },
  listHeaderWrap: { gap: 12, marginBottom: 4 },

  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    ...SHADOWS.sm,
  },
  statLabel: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  statValue: { fontSize: 20, fontWeight: '800', color: '#0F172A', marginTop: 4 },

  filterBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 10,
    ...SHADOWS.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 9,
    paddingHorizontal: 10,
    height: 38,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 12.5, color: '#0F172A', paddingVertical: 0 },
  filterPillsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  filterTab: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  filterTabActive: { backgroundColor: '#EEF2FF', borderWidth: 1, borderColor: '#6366F1' },
  filterTabText: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  filterTabTextActive: { color: '#4338CA', fontWeight: '700' },
  sortBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  sortBtnText: { fontSize: 11, fontWeight: '600', color: '#334155' },

  roleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
    ...SHADOWS.sm,
  },
  cardTopRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  roleName: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  roleDesc: { fontSize: 11.5, color: '#64748B', marginTop: 2, lineHeight: 16 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, borderWidth: 1 },
  statusActiveBg: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  statusInactiveBg: { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
  statusPillText: { fontSize: 10.5, fontWeight: '700' },
  statusActiveText: { color: '#047857' },
  statusInactiveText: { color: '#475569' },

  metaRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  metaChipIndigo: { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE' },
  metaChipText: { fontSize: 11, fontWeight: '600', color: '#475569' },

  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  actionBtnText: { fontSize: 11, fontWeight: '600', color: '#475569' },
  warnBtn: { borderColor: '#FDE68A', backgroundColor: '#FFFBEB' },
  successBtn: { borderColor: '#A7F3D0', backgroundColor: '#ECFDF5' },
  deleteBtn: {
    marginLeft: 'auto',
    padding: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },

  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 14.5, fontWeight: '700', color: '#1E293B' },
  emptySubtitle: { fontSize: 12, color: '#64748B', textAlign: 'center' },

  paginationBox: { paddingTop: 12, alignItems: 'center', gap: 10 },
  paginationSummary: { fontSize: 11.5, color: '#64748B' },
  paginationControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pageBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  pageBtnDisabled: { opacity: 0.45 },
  pageBtnText: { fontSize: 12, fontWeight: '600', color: '#0F172A' },
  pageBtnTextDisabled: { color: '#94A3B8' },
  pageNumBox: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#0F172A',
  },
  pageNumText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'flex-end',
  },
  detailSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '86%',
    ...SHADOWS.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  modalIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  modalSubtitle: { fontSize: 11.5, color: '#64748B' },
  detailBody: { maxHeight: 450 },
  detailBodyContent: { padding: 16, gap: 16 },
  detailBlock: { gap: 8 },
  detailLabel: { fontSize: 10.5, fontWeight: '700', color: '#64748B', letterSpacing: 0.5 },
  detailText: { fontSize: 13, color: '#1E293B', lineHeight: 19 },
  mutedText: { fontSize: 12, color: '#94A3B8', fontStyle: 'italic' },
  userRow: {
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  userRowName: { fontSize: 12.5, fontWeight: '700', color: '#0F172A' },
  userRowEmail: { fontSize: 11, color: '#64748B', marginTop: 1 },
  permModuleBlock: {
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  permModuleTitle: { fontSize: 11.5, fontWeight: '800', color: '#0F172A' },
  permBadgesWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  permBadge: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  permBadgeText: { fontSize: 10.5, fontWeight: '700', color: '#047857' },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  dupBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  dupBtnText: { fontSize: 12.5, fontWeight: '700', color: '#475569' },
  editModalBtn: {
    flex: 1.5,
    paddingVertical: 11,
    borderRadius: 10,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
  },
  editModalBtnText: { fontSize: 12.5, fontWeight: '700', color: '#FFFFFF' },
});
