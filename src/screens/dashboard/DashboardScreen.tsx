import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { UserProfile } from '../../api/types';
import { getSession } from '../../storage/session';
import { agencyService } from '../../api/agency.service';
import { AgencyItem } from '../../types/agency.types';
import { COLORS, SHADOWS } from '../../constants/theme';
import { AppIcon } from '../../components/AppIcon';
import { SuperAdminDrawer } from '../../components/drawer/SuperAdminDrawer';

interface OverviewStats {
  totalAgencies: number;
  activeAgencies: number;
  totalTeamMembers: number;
  systemHealth: string;
}

const STATUS_TABS = ['All', 'ACTIVE', 'INACTIVE'] as const;

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [agencies, setAgencies] = useState<AgencyItem[]>([]);
  const [stats, setStats] = useState<OverviewStats>({
    totalAgencies: 0,
    activeAgencies: 0,
    totalTeamMembers: 0,
    systemHealth: '99.98% Normal',
  });

  // Server-side search, filter & pagination (mirrors Web SuperAdminDashboardPage)
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_TABS)[number]>('All');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isDrawerOpen]);

  const loadOverviewData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const [sessionRes, agenciesRes] = await Promise.allSettled([
          getSession(),
          agencyService.getAgencies({
            page,
            limit,
            search: debouncedSearch.trim() || undefined,
            status: statusFilter !== 'All' ? statusFilter : undefined,
          }),
        ]);

        if (sessionRes.status === 'fulfilled' && sessionRes.value?.user) {
          setUser(sessionRes.value.user);
        }

        if (agenciesRes.status === 'fulfilled') {
          const items = agenciesRes.value.items || [];
          const totalCount = agenciesRes.value.total ?? items.length;
          const activeCount = items.filter((a) => a.status === 'ACTIVE').length;
          const staffTotal = items.reduce((acc, a) => acc + (a.totalTeamMembers || 0), 0);

          setAgencies(items);
          setTotal(totalCount);
          setStats({
            totalAgencies: totalCount,
            activeAgencies: activeCount,
            totalTeamMembers: staffTotal,
            systemHealth: '99.98% Normal',
          });
        }
      } catch (err) {
        console.error('Failed to load Super Admin overview:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, debouncedSearch, statusFilter]
  );

  useEffect(() => {
    if (isFocused) {
      loadOverviewData();
    }
  }, [isFocused, loadOverviewData]);

  const userInitials = user?.firstName
    ? `${user.firstName.charAt(0)}${(user.lastName || '').charAt(0)}`.toUpperCase()
    : 'SA';

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="dark-content" />

      <SuperAdminDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="Dashboard"
      />

      {/* ─── Top Bar ──────────────────────────────────────────────────────── */}
      <View style={[styles.topHeader, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsDrawerOpen(true)}
            style={styles.menuBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <AppIcon name="menu" size={20} color={COLORS.textDark} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerBrand}>IntefAI Admin</Text>
            <Text style={styles.headerRole}>SUPER_ADMIN</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('AgencyForm', {})}
            style={styles.headerProvisionBtn}>
            <AppIcon name="plus" size={13} color="#FFFFFF" />
            <Text style={styles.headerProvisionText}>Provision Agency</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setIsDrawerOpen(true)}
            style={styles.avatarPill}>
            <Text style={styles.avatarPillText}>{userInitials}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ─── Scrollable Content ───────────────────────────────────────────── */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadOverviewData(true)}
            colors={['#4F46E5']}
            tintColor="#4F46E5"
          />
        }>
        {/* Title & Console Badges (Mirrors Web SuperAdminHeader) */}
        <View style={styles.heroSection}>
          <View style={styles.badgesRow}>
            <View style={styles.consoleBadge}>
              <AppIcon name="shield" size={11} color="#4F46E5" />
              <Text style={styles.consoleBadgeText}>Super Admin Console</Text>
            </View>
            <View style={styles.controlBadge}>
              <Text style={styles.controlBadgeText}>Platform Control</Text>
            </View>
          </View>

          <Text style={styles.pageTitle}>Super Admin Overview</Text>
          <Text style={styles.pageSubtitle}>
            Master administration portal for platform multi-tenant agency management
          </Text>
        </View>

        {/* ─── 4 KPI Summary Cards (2x2 Grid) ─────────────────────────────── */}
        <View style={styles.kpiGrid}>
          {/* Total Agencies */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiTopRow}>
              <Text style={styles.kpiLabel}>TOTAL AGENCIES</Text>
              <View style={styles.kpiBadgeGreen}>
                <Text style={styles.kpiBadgeGreenText}>+12% this month</Text>
              </View>
            </View>
            <Text style={styles.kpiValue}>{stats.totalAgencies}</Text>
          </View>

          {/* Active Agencies */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiTopRow}>
              <Text style={styles.kpiLabel}>ACTIVE AGENCIES</Text>
              <View style={styles.kpiBadgeGreen}>
                <Text style={styles.kpiBadgeGreenText}>98% healthy</Text>
              </View>
            </View>
            <Text style={styles.kpiValue}>{stats.activeAgencies}</Text>
          </View>

          {/* Platform Team Members */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiTopRow}>
              <Text style={styles.kpiLabel}>PLATFORM TEAM</Text>
              <View style={styles.kpiBadgeGreen}>
                <Text style={styles.kpiBadgeGreenText}>+24 new</Text>
              </View>
            </View>
            <Text style={styles.kpiValue}>{stats.totalTeamMembers}</Text>
          </View>

          {/* System Cluster Status */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiTopRow}>
              <Text style={styles.kpiLabel}>CLUSTER STATUS</Text>
              <View style={styles.kpiBadgeGreen}>
                <Text style={styles.kpiBadgeGreenText}>Optimal</Text>
              </View>
            </View>
            <Text style={styles.kpiValueHealth}>{stats.systemHealth}</Text>
          </View>
        </View>

        {/* ─── Registered Agencies Section ────────────────────────────────── */}
        <View style={styles.agenciesCard}>
          {/* Section Header */}
          <View style={styles.agenciesHeader}>
            <View style={styles.agenciesTitleRow}>
              <AppIcon name="building" size={18} color="#4F46E5" />
              <Text style={styles.agenciesTitle}>Registered Agencies</Text>
              <View style={styles.totalPill}>
                <Text style={styles.totalPillText}>{total} Total</Text>
              </View>
            </View>

            {/* Search Input */}
            <View style={styles.searchBox}>
              <AppIcon name="search" size={15} color="#9CA3AF" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search agencies by name or email..."
                placeholderTextColor="#9CA3AF"
                value={searchInput}
                onChangeText={setSearchInput}
              />
              {searchInput.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchInput('')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <AppIcon name="close" size={14} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>

            {/* Status Filter Pills */}
            <View style={styles.statusRow}>
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab;
                return (
                  <TouchableOpacity
                    key={tab}
                    onPress={() => {
                      setStatusFilter(tab);
                      setPage(1);
                    }}
                    style={[styles.statusTab, active && styles.statusTabActive]}>
                    <Text style={[styles.statusTabText, active && styles.statusTabTextActive]}>
                      {tab === 'All' ? 'All Statuses' : tab}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Agencies List */}
          {loading && !refreshing ? (
            <View style={styles.loaderBox}>
              <ActivityIndicator size="large" color="#4F46E5" />
              <Text style={styles.loaderText}>Loading registered agencies...</Text>
            </View>
          ) : agencies.length === 0 ? (
            <View style={styles.emptyBox}>
              <AppIcon name="alert" size={30} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No agencies found</Text>
              <Text style={styles.emptySubtitle}>
                No agency accounts matched your filter criteria. Try adjusting your search query or filters.
              </Text>
            </View>
          ) : (
            <View style={styles.agencyRows}>
              {agencies.map((agency) => {
                const companyName =
                  (agency as any).companyInfo?.name ||
                  (agency as any).agencyName ||
                  `${agency.firstName} Agency`;
                const ownerName = `${agency.firstName || ''} ${agency.lastName || ''}`.trim();
                const initials = companyName.slice(0, 2).toUpperCase();
                const isActive = agency.status === 'ACTIVE';

                return (
                  <View key={agency.id} style={styles.agencyRow}>
                    {/* Top: Avatar + Name + Status */}
                    <View style={styles.agencyRowTop}>
                      <View style={styles.agencyAvatar}>
                        <Text style={styles.agencyAvatarText}>{initials}</Text>
                      </View>
                      <View style={styles.agencyNameCol}>
                        <Text style={styles.agencyName} numberOfLines={1}>
                          {companyName}
                        </Text>
                        <Text style={styles.agencyOwner} numberOfLines={1}>
                          Owner: {ownerName || '—'}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.agencyStatusPill,
                          isActive ? styles.statusActiveBg : styles.statusInactiveBg,
                        ]}>
                        <Text
                          style={[
                            styles.agencyStatusText,
                            isActive ? styles.statusActiveText : styles.statusInactiveText,
                          ]}>
                          {agency.status}
                        </Text>
                      </View>
                    </View>

                    {/* Contact & Scope */}
                    <View style={styles.agencyMetaBox}>
                      <View style={styles.agencyContactCol}>
                        <Text style={styles.agencyEmail} numberOfLines={1}>
                          {agency.email}
                        </Text>
                        {agency.phone ? (
                          <Text style={styles.agencyPhone}>{agency.phone}</Text>
                        ) : null}
                      </View>

                      <View style={styles.scopeBadges}>
                        <View style={styles.scopeItem}>
                          <AppIcon name="users" size={12} color="#64748B" />
                          <Text style={styles.scopeText}>
                            {agency.totalTeamMembers || 0} Staff
                          </Text>
                        </View>
                        <View style={styles.scopeItem}>
                          <AppIcon name="briefcase" size={12} color="#64748B" />
                          <Text style={styles.scopeText}>
                            {agency.totalClients || 0} Clients
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Footer: Joined Date + Inspect */}
                    <View style={styles.agencyRowFooter}>
                      <Text style={styles.joinedDate}>
                        Joined: {agency.joinedAt || 'Recent'}
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => navigation.navigate('AgencyForm', { id: agency.id })}
                        style={styles.inspectBtn}>
                        <Text style={styles.inspectBtnText}>Inspect</Text>
                        <AppIcon name="chevron-right" size={13} color="#4F46E5" />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Server-Side Pagination */}
          {total > 0 && (
            <View style={styles.paginationFooter}>
              <Text style={styles.paginationText}>
                Showing {startIndex} to {endIndex} of {total} agencies
              </Text>
              <View style={styles.paginationControls}>
                <TouchableOpacity
                  style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                  disabled={page <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}>
                  <Text style={[styles.pageBtnText, page <= 1 && styles.pageBtnTextDisabled]}>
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
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topHeader: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    ...SHADOWS.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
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
  headerBrand: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerRole: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerProvisionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    minHeight: 36,
  },
  headerProvisionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  avatarPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4338CA',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
  },
  heroSection: {
    gap: 6,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  consoleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 14,
  },
  consoleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4338CA',
  },
  controlBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 14,
  },
  controlBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  pageSubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    lineHeight: 18,
  },

  // KPI Grid
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 13,
    gap: 8,
    ...SHADOWS.sm,
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    flexWrap: 'wrap',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  kpiBadgeGreen: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  kpiBadgeGreenText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#059669',
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  kpiValueHealth: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },

  // Registered Agencies Card
  agenciesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  agenciesHeader: {
    padding: 14,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  agenciesTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  agenciesTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  totalPill: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  totalPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4338CA',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    paddingVertical: 0,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusTabActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#6366F1',
  },
  statusTabText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  statusTabTextActive: {
    color: '#4338CA',
    fontWeight: '700',
  },

  loaderBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loaderText: {
    fontSize: 12.5,
    color: '#64748B',
  },
  emptyBox: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },

  agencyRows: {},
  agencyRow: {
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  agencyRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  agencyAvatar: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  agencyAvatarText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#4338CA',
  },
  agencyNameCol: {
    flex: 1,
  },
  agencyName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  agencyOwner: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 1,
  },
  agencyStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusActiveBg: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  statusInactiveBg: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  agencyStatusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusActiveText: {
    color: '#047857',
  },
  statusInactiveText: {
    color: '#475569',
  },
  agencyMetaBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 9,
  },
  agencyContactCol: {
    flex: 1,
  },
  agencyEmail: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
  },
  agencyPhone: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  scopeBadges: {
    flexDirection: 'row',
    gap: 10,
  },
  scopeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scopeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  agencyRowFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  joinedDate: {
    fontSize: 11,
    color: '#64748B',
  },
  inspectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#EEF2FF',
  },
  inspectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },

  paginationFooter: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    alignItems: 'center',
    gap: 10,
  },
  paginationText: {
    fontSize: 11.5,
    color: '#64748B',
  },
  paginationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pageBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  pageBtnDisabled: {
    opacity: 0.45,
  },
  pageBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },
  pageBtnTextDisabled: {
    color: '#94A3B8',
  },
  pageNumBox: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#0F172A',
  },
  pageNumText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
