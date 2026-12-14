import React, { useEffect, useState, useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useAgencyManagement } from '../../hooks/useAgencyManagement';
import { ScreenHeader } from '../../components/ScreenHeader';
import { StatCard } from '../../components/StatCard';
import { AgencyCard } from '../../components/AgencyCard';
import { Pagination } from '../../components/common/Pagination';
import { AppIcon } from '../../components/AppIcon';
import { SuperAdminDrawer } from '../../components/drawer/SuperAdminDrawer';
import { DeleteConfirmModal } from '../../components/DeleteConfirmModal';
import type { AgencyItem, AgencyStatusFilter } from '../../types/agency.types';
import { COLORS, SHADOWS, TYPOGRAPHY } from '../../constants/theme';

const STATUS_FILTERS: AgencyStatusFilter[] = ['All', 'ACTIVE', 'INACTIVE'];

export default function AgencyListScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();

  const {
    agencies,
    loading,
    fetchingMore,
    submitting,
    total,
    search,
    statusFilter,
    deleteModalVisible,
    selectedAgency,
    fetchAgencies,
    loadMore,
    deleteAgency,
    toggleAgencyStatus,
    openDeleteModal,
    closeDeleteModal,
    handleSearchChange,
    handleStatusFilterChange,
    // added pagination state and handler
    currentPage,
    handlePageChange,
  } = useAgencyManagement();

  // Local state for drawer and search input
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(search);
  const searchTimerRef = useRef<any>(null);

  // Reload when screen comes back into focus (after create/edit)
  useEffect(() => {
    if (isFocused) {
      fetchAgencies(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFocused]);

  // Clean up debounce timer on unmount
  useEffect(() => {
    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  // Debounce search — 400ms after user stops typing
  const handleInputChange = (text: string) => {
    setSearchInput(text);
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }
    searchTimerRef.current = setTimeout(() => {
      handleSearchChange(text);
    }, 400);
  };

  const activeCount = agencies.filter(a => a.status === 'ACTIVE').length;
  const inactiveCount = agencies.filter(a => a.status === 'INACTIVE').length;

  // ─── Render: loading state ──────────────────────────────────────────────────
  const renderLoading = () => (
    <View style={styles.centeredState}>
      <ActivityIndicator size="large" color={COLORS.textDark} />
      <Text style={styles.loadingText}>Loading agencies...</Text>
    </View>
  );

  // ─── Render: empty state ────────────────────────────────────────────────────
  const renderEmpty = () => (
    <View style={styles.centeredState}>
      <View style={styles.emptyIconBox}>
        <AppIcon name="building" size={32} color={COLORS.textMuted} />
      </View>
      <Text style={styles.emptyTitle}>No agencies found</Text>
      <Text style={styles.emptySubtitle}>
        {search || statusFilter !== 'All'
          ? 'Try adjusting your search criteria or filter status.'
          : 'Get started by provisioning your first partner agency.'}
      </Text>
      {!search && statusFilter === 'All' && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.navigate('AgencyForm', {})}
          style={styles.emptyActionBtn}>
          <AppIcon name="plus" size={14} color="#FFFFFF" />
          <Text style={styles.emptyActionBtnText}>Provision New Agency</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  // ─── Render: FlatList footer (load-more spinner) ────────────────────────────
  const totalPages = Math.ceil(total / 10);

  const renderFooter = () => {
    if (!fetchingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={COLORS.textDark} />
        <Text style={styles.footerLoaderText}>Loading more tenants...</Text>
      </View>
    );
  };

  // ─── Render: individual card ────────────────────────────────────────────────
  const renderCard = ({ item }: { item: AgencyItem }) => (
    <AgencyCard
      agency={item}
      onEdit={agency =>
        navigation.navigate('AgencyForm', { id: agency.id })
      }
      onDelete={openDeleteModal}
      onToggleStatus={toggleAgencyStatus}
    />
  );

  return (
    <View style={styles.root}>
      {/* ─── Global Side Drawer ────────────────────────────────────────────── */}
      <SuperAdminDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="AgencyList"
      />

      {/* Screen header with Drawer & Back options */}
      <ScreenHeader
        title="Agency Management"
        subtitle="Provision & manage partner agency accounts"
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsDrawerOpen(true)}
            style={styles.headerMenuBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <AppIcon name="menu" size={18} color={COLORS.textDark} />
          </TouchableOpacity>
        }
      />

      {/* Stat cards row */}
      <View style={styles.statsSection}>
        <FlatList
          horizontal
          data={[
            { label: 'Total', value: total, icon: 'building' as const },
            { label: 'Active', value: activeCount, icon: 'check' as const },
            { label: 'Inactive', value: inactiveCount, icon: 'alert' as const },
          ]}
          keyExtractor={item => item.label}
          renderItem={({ item }) => (
            <StatCard
              label={item.label}
              value={item.value}
              icon={item.icon}
            />
          )}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statsRow}
        />
      </View>

      {/* Search input */}
      <View style={styles.searchSection}>
        <View style={styles.searchWrap}>
          <AppIcon name="search" size={16} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by agency name or email..."
            placeholderTextColor={COLORS.textMuted}
            value={searchInput}
            onChangeText={handleInputChange}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {searchInput.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => handleInputChange('')}
              style={styles.clearBtn}>
              <AppIcon name="close" size={14} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Status filter pills */}
      <View style={styles.filterRow}>
        {STATUS_FILTERS.map(filter => (
          <TouchableOpacity
            key={filter}
            activeOpacity={0.75}
            onPress={() => handleStatusFilterChange(filter)}
            style={[
              styles.filterPill,
              statusFilter === filter && styles.filterPillActive,
            ]}>
            <Text
              style={[
                styles.filterPillText,
                statusFilter === filter && styles.filterPillTextActive,
              ]}>
              {filter === 'All' ? 'All Tenants' : filter}
            </Text>
          </TouchableOpacity>
        ))}

        {/* Record count pill */}
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>{total} Records</Text>
        </View>
      </View>

      {/* Agency list */}
      {loading ? (
        renderLoading()
      ) : (
        <FlatList
          data={agencies}
          keyExtractor={(item, index) => item.id || String(index)}
          renderItem={renderCard}
          contentContainerStyle={[
            styles.listContent,
            agencies.length === 0 && styles.listContentEmpty,
          ]}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Fixed Primary Button — Provision Agency */}
      <View style={styles.fabWrap}>
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => navigation.navigate('AgencyForm', {})}
          style={styles.fab}>
          <AppIcon name="plus" size={18} color="#FFFFFF" />
          <Text style={styles.fabText}>Provision New Agency</Text>
        </TouchableOpacity>
      </View>

      {/* Delete confirmation modal */}
      <DeleteConfirmModal
        visible={deleteModalVisible}
        agency={selectedAgency}
        submitting={submitting}
        onCancel={closeDeleteModal}
        onConfirm={() =>
          selectedAgency ? deleteAgency(selectedAgency.id) : Promise.resolve(false)
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerMenuBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ─── Stats ────────────────────────────────────────────────────────────────
  statsSection: {
    marginTop: 14,
    marginBottom: 4,
  },
  statsRow: {
    paddingHorizontal: 20,
    paddingVertical: 4,
    gap: 8,
  },

  // ─── Search ───────────────────────────────────────────────────────────────
  searchSection: {
    paddingHorizontal: 20,
    marginTop: 10,
    marginBottom: 10,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
    ...SHADOWS.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textDark,
    fontWeight: '500',
    paddingVertical: 0,
    height: '100%',
  },
  clearBtn: {
    padding: 4,
  },

  // ─── Filter pills ─────────────────────────────────────────────────────────
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 14,
    alignItems: 'center',
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  filterPillActive: {
    backgroundColor: '#111111',
    borderColor: '#111111',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  countPill: {
    marginLeft: 'auto',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#F0F0F0',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  countPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textDark,
  },

  // ─── List ─────────────────────────────────────────────────────────────────
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 90, // Space for button
  },
  listContentEmpty: {
    flexGrow: 1,
  },

  // ─── States ───────────────────────────────────────────────────────────────
  centeredState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingBottom: 60,
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111111',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 8,
  },
  emptyActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  footerLoader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  footerLoaderText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '500',
  },

  // ─── Floating Action Button ───────────────────────────────────────────────
  fabWrap: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },
  fab: {
    flexDirection: 'row',
    backgroundColor: '#111111',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...SHADOWS.md,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
