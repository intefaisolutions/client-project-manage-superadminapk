import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Modal,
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
import {
  activityLogsService,
  ActivityLogItem,
} from '../../api/activityLogs.service';
import { AppIcon } from '../../components/AppIcon';
import { SuperAdminDrawer } from '../../components/drawer/SuperAdminDrawer';
import { SHADOWS } from '../../constants/theme';

const ENTITY_OPTIONS = [
  { label: 'All Entities', value: '' },
  { label: 'Tasks', value: 'Task' },
  { label: 'Projects', value: 'Project' },
  { label: 'Clients', value: 'Client' },
  { label: 'Users', value: 'User' },
];

const ACTION_OPTIONS = [
  { label: 'All Actions', value: '' },
  { label: 'Task Created', value: 'TASK_CREATED' },
  { label: 'Task Updated', value: 'TASK_UPDATED' },
  { label: 'Task Assigned', value: 'TASK_ASSIGNED' },
  { label: 'Status Changed', value: 'TASK_STATUS_CHANGED' },
];

function getEntityBadgeStyle(type: string) {
  switch ((type || '').toUpperCase()) {
    case 'TASK':
      return { bg: '#DBEAFE', text: '#1E40AF', border: '#BFDBFE' };
    case 'PROJECT':
      return { bg: '#F3E8FF', text: '#6B21A8', border: '#E9D5FF' };
    case 'CLIENT':
      return { bg: '#D1FAE5', text: '#065F46', border: '#A7F3D0' };
    case 'USER':
      return { bg: '#FEF3C7', text: '#92400E', border: '#FDE68A' };
    default:
      return { bg: '#F1F5F9', text: '#334155', border: '#E2E8F0' };
  }
}

export default function ActivityLogsScreen() {
  const insets = useSafeAreaInsets();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [entityType, setEntityType] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  // Modals
  const [isEntityPickerOpen, setIsEntityPickerOpen] = useState(false);
  const [isActionPickerOpen, setIsActionPickerOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<ActivityLogItem | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isEntityPickerOpen) {
        setIsEntityPickerOpen(false);
        return true;
      }
      if (isActionPickerOpen) {
        setIsActionPickerOpen(false);
        return true;
      }
      if (isDetailModalOpen) {
        setIsDetailModalOpen(false);
        return true;
      }
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isEntityPickerOpen, isActionPickerOpen, isDetailModalOpen, isDrawerOpen]);

  const fetchLogs = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorMsg(null);

      try {
        const res = await activityLogsService.getActivityLogs({
          page,
          limit,
          search: debouncedSearch.trim() || undefined,
          entityType: entityType || undefined,
          action: actionFilter || undefined,
        });
        setLogs(res.items);
        setTotal(res.total);
      } catch (err: any) {
        setErrorMsg(err?.message || 'Failed to load activity logs');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, limit, debouncedSearch, entityType, actionFilter]
  );

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const openLogDetails = (log: ActivityLogItem) => {
    setSelectedLog(log);
    setIsDetailModalOpen(true);
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);

  const selectedEntityLabel =
    ENTITY_OPTIONS.find((o) => o.value === entityType)?.label || 'All Entities';
  const selectedActionLabel =
    ACTION_OPTIONS.find((o) => o.value === actionFilter)?.label || 'All Actions';

  const renderLogCard = ({ item: log }: { item: ActivityLogItem }) => {
    const badgeStyle = getEntityBadgeStyle(log.entityType);
    const actorFullName = log.actorId
      ? `${log.actorId.firstName || ''} ${log.actorId.lastName || ''}`.trim()
      : log.actorName || 'System';
    const actorInitials = log.actorId
      ? `${(log.actorId.firstName || 'S')[0]}${(log.actorId.lastName || '')[0] || ''}`.toUpperCase()
      : (actorFullName[0] || 'S').toUpperCase();

    return (
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={() => openLogDetails(log)}
        style={styles.logCard}>
        {/* Top row: Entity pill + Action + Chevron */}
        <View style={styles.logTopRow}>
          <View
            style={[
              styles.entityPill,
              { backgroundColor: badgeStyle.bg, borderColor: badgeStyle.border },
            ]}>
            <Text style={[styles.entityPillText, { color: badgeStyle.text }]}>
              {log.entityType}
            </Text>
          </View>

          <View style={styles.actionPill}>
            <Text style={styles.actionPillText} numberOfLines={1}>
              {log.action}
            </Text>
          </View>

          <AppIcon name="chevron-right" size={14} color="#94A3B8" />
        </View>

        {/* Description */}
        <Text style={styles.logDescription} numberOfLines={2}>
          {log.description}
        </Text>

        {/* Bottom row: Actor + Timestamp */}
        <View style={styles.logBottomRow}>
          <View style={styles.actorWrap}>
            <View style={styles.actorAvatar}>
              <Text style={styles.actorAvatarText}>{actorInitials}</Text>
            </View>
            <Text style={styles.actorName} numberOfLines={1}>
              {actorFullName || 'System'}
            </Text>
          </View>

          <Text style={styles.timestampText}>
            {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const renderPickerModal = (
    visible: boolean,
    onClose: () => void,
    title: string,
    options: { label: string; value: string }[],
    selectedVal: string,
    onSelect: (val: string) => void
  ) => (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.pickerBackdrop} />
      </TouchableWithoutFeedback>
      <View style={[styles.pickerSheet, { paddingBottom: Math.max(16, insets.bottom + 8) }]}>
        <View style={styles.pickerHeader}>
          <Text style={styles.pickerTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <AppIcon name="close" size={16} color="#64748B" />
          </TouchableOpacity>
        </View>
        <ScrollView>
          {options.map((opt) => {
            const active = selectedVal === opt.value;
            return (
              <TouchableOpacity
                key={opt.value || 'all'}
                style={[styles.pickerOption, active && styles.pickerOptionActive]}
                onPress={() => {
                  onSelect(opt.value);
                  onClose();
                }}>
                <Text style={[styles.pickerOptionText, active && styles.pickerOptionTextActive]}>
                  {opt.label}
                </Text>
                {active && <AppIcon name="check" size={14} color="#4F46E5" />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <StatusBar barStyle="dark-content" />

      <SuperAdminDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="ActivityLogs"
      />

      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsDrawerOpen(true)}
            style={styles.menuBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <AppIcon name="menu" size={20} color="#0F172A" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerOverline}>SUPER ADMIN CONSOLE</Text>
            <Text style={styles.headerTitle}>Activity & Audit Logs</Text>
          </View>
        </View>

        <View style={styles.totalPill}>
          <Text style={styles.totalPillText}>{total} Events</Text>
        </View>
      </View>

      {/* Search & Filter Bar */}
      <View style={styles.filterSection}>
        <Text style={styles.subtitleText}>
          Track all system events, user actions, and modifications.
        </Text>

        <View style={styles.searchBox}>
          <AppIcon name="search" size={15} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by action, description or user..."
            placeholderTextColor="#94A3B8"
            value={searchInput}
            onChangeText={setSearchInput}
          />
          {searchInput.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchInput('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <AppIcon name="close" size={14} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filterPillsRow}>
          <TouchableOpacity
            style={[styles.filterBtn, entityType ? styles.filterBtnActive : null]}
            onPress={() => setIsEntityPickerOpen(true)}>
            <AppIcon name="layers" size={12} color={entityType ? '#4F46E5' : '#64748B'} />
            <Text
              style={[styles.filterBtnText, entityType ? styles.filterBtnTextActive : null]}
              numberOfLines={1}>
              {selectedEntityLabel}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterBtn, actionFilter ? styles.filterBtnActive : null]}
            onPress={() => setIsActionPickerOpen(true)}>
            <AppIcon name="activity" size={12} color={actionFilter ? '#4F46E5' : '#64748B'} />
            <Text
              style={[styles.filterBtnText, actionFilter ? styles.filterBtnTextActive : null]}
              numberOfLines={1}>
              {selectedActionLabel}
            </Text>
          </TouchableOpacity>

          {(entityType || actionFilter || searchInput) && (
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={() => {
                setEntityType('');
                setActionFilter('');
                setSearchInput('');
                setPage(1);
              }}>
              <Text style={styles.clearBtnText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Error Banner */}
      {errorMsg && (
        <View style={styles.errorBanner}>
          <AppIcon name="alert" size={15} color="#B91C1C" />
          <Text style={styles.errorBannerText}>{errorMsg}</Text>
        </View>
      )}

      {/* Logs FlatList */}
      {loading && !refreshing ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loaderText}>Loading activity logs...</Text>
        </View>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item._id}
          renderItem={renderLogCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchLogs(true)}
              colors={['#4F46E5']}
              tintColor="#4F46E5"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconWrap}>
                <AppIcon name="activity" size={28} color="#94A3B8" />
              </View>
              <Text style={styles.emptyTitle}>No activity logs found</Text>
              <Text style={styles.emptySubtitle}>
                No activity logs found matching your filters.
              </Text>
            </View>
          }
          ListFooterComponent={() =>
            total > 0 ? (
              <View style={styles.paginationBox}>
                <Text style={styles.paginationSummary}>
                  Showing {startIndex} to {endIndex} of {total} logs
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
            ) : null
          }
        />
      )}

      {/* ─── Log Details Modal ─────────────────────────────────────────────── */}
      <Modal
        visible={isDetailModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsDetailModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <TouchableWithoutFeedback onPress={() => setIsDetailModalOpen(false)}>
            <View style={StyleSheet.absoluteFill} />
          </TouchableWithoutFeedback>

          <View style={[styles.detailSheet, { paddingBottom: Math.max(18, insets.bottom + 10) }]}>
            {selectedLog && (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.modalHeaderLeft}>
                    <View style={styles.modalIconWrap}>
                      <AppIcon name="activity" size={16} color="#4F46E5" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle}>{selectedLog.action}</Text>
                      <Text style={styles.modalSubtitle} numberOfLines={2}>
                        {selectedLog.description}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => setIsDetailModalOpen(false)}
                    style={styles.modalCloseBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <AppIcon name="close" size={16} color="#64748B" />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  style={styles.detailBody}
                  contentContainerStyle={styles.detailBodyContent}>
                  <View style={styles.detailGrid}>
                    <View style={styles.detailCell}>
                      <Text style={styles.detailLabel}>Actor</Text>
                      <Text style={styles.detailValue}>
                        {selectedLog.actorId
                          ? `${selectedLog.actorId.firstName || ''} ${selectedLog.actorId.lastName || ''}`.trim()
                          : selectedLog.actorName || 'System'}
                      </Text>
                      {selectedLog.actorId?.email ? (
                        <Text style={styles.detailSubValue}>{selectedLog.actorId.email}</Text>
                      ) : null}
                    </View>

                    <View style={styles.detailCell}>
                      <Text style={styles.detailLabel}>Timestamp</Text>
                      <Text style={styles.detailValue}>
                        {new Date(selectedLog.createdAt).toLocaleString()}
                      </Text>
                    </View>

                    <View style={styles.detailCell}>
                      <Text style={styles.detailLabel}>Entity Type</Text>
                      <View
                        style={[
                          styles.entityPill,
                          {
                            alignSelf: 'flex-start',
                            marginTop: 4,
                            backgroundColor: getEntityBadgeStyle(selectedLog.entityType).bg,
                            borderColor: getEntityBadgeStyle(selectedLog.entityType).border,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.entityPillText,
                            { color: getEntityBadgeStyle(selectedLog.entityType).text },
                          ]}>
                          {selectedLog.entityType}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.detailCell}>
                      <Text style={styles.detailLabel}>Entity ID</Text>
                      <Text style={styles.entityIdMono} numberOfLines={1}>
                        {selectedLog.entityId}
                      </Text>
                    </View>
                  </View>

                  {(selectedLog.before || selectedLog.after) && (
                    <View style={styles.changesSection}>
                      <Text style={styles.changesHeading}>Data Changes</Text>

                      {selectedLog.before && (
                        <View style={styles.diffBlock}>
                          <Text style={styles.diffLabel}>BEFORE</Text>
                          <ScrollView horizontal style={styles.jsonBox}>
                            <Text style={styles.jsonText}>
                              {JSON.stringify(selectedLog.before, null, 2)}
                            </Text>
                          </ScrollView>
                        </View>
                      )}

                      {selectedLog.after && (
                        <View style={styles.diffBlock}>
                          <Text style={styles.diffLabel}>AFTER</Text>
                          <ScrollView horizontal style={[styles.jsonBox, styles.jsonBoxAfter]}>
                            <Text style={styles.jsonText}>
                              {JSON.stringify(selectedLog.after, null, 2)}
                            </Text>
                          </ScrollView>
                        </View>
                      )}
                    </View>
                  )}
                </ScrollView>

                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    style={styles.closeModalBtn}
                    onPress={() => setIsDetailModalOpen(false)}>
                    <Text style={styles.closeModalBtnText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Filter Pickers */}
      {renderPickerModal(
        isEntityPickerOpen,
        () => setIsEntityPickerOpen(false),
        'Filter by Entity',
        ENTITY_OPTIONS,
        entityType,
        (val) => {
          setEntityType(val);
          setPage(1);
        }
      )}

      {renderPickerModal(
        isActionPickerOpen,
        () => setIsActionPickerOpen(false),
        'Filter by Action',
        ACTION_OPTIONS,
        actionFilter,
        (val) => {
          setActionFilter(val);
          setPage(1);
        }
      )}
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
  headerOverline: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4F46E5',
    letterSpacing: 0.6,
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  totalPill: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 14,
  },
  totalPillText: { fontSize: 11, fontWeight: '700', color: '#4338CA' },

  filterSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  subtitleText: { fontSize: 12, color: '#64748B' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 12.5, color: '#0F172A', paddingVertical: 0 },
  filterPillsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    maxWidth: 150,
  },
  filterBtnActive: { backgroundColor: '#EEF2FF', borderColor: '#6366F1' },
  filterBtnText: { fontSize: 11.5, fontWeight: '600', color: '#475569' },
  filterBtnTextActive: { color: '#4338CA', fontWeight: '700' },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  clearBtnText: { fontSize: 11.5, fontWeight: '700', color: '#B91C1C' },

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderBottomWidth: 1,
    borderBottomColor: '#FECACA',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  errorBannerText: { flex: 1, fontSize: 12, color: '#B91C1C', fontWeight: '500' },

  loaderBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loaderText: { fontSize: 12.5, color: '#64748B' },
  listContent: { padding: 14, gap: 10, paddingBottom: 32 },

  logCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 13,
    gap: 8,
    ...SHADOWS.sm,
  },
  logTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  entityPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 12,
    borderWidth: 1,
  },
  entityPillText: { fontSize: 10.5, fontWeight: '700' },
  actionPill: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  actionPillText: { fontSize: 11, fontWeight: '700', color: '#334155', fontFamily: 'monospace' },
  logDescription: { fontSize: 13, color: '#1E293B', lineHeight: 18, fontWeight: '500' },
  logBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  actorWrap: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  actorAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actorAvatarText: { fontSize: 10, fontWeight: '800', color: '#1D4ED8' },
  actorName: { fontSize: 12, fontWeight: '600', color: '#0F172A', flex: 1 },
  timestampText: { fontSize: 10.5, color: '#64748B' },

  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 32,
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  emptyIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 14.5, fontWeight: '700', color: '#1E293B' },
  emptySubtitle: { fontSize: 12, color: '#64748B', textAlign: 'center' },

  paginationBox: {
    paddingTop: 14,
    paddingBottom: 10,
    alignItems: 'center',
    gap: 10,
  },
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

  // Detail Modal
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
    paddingHorizontal: 16,
    paddingVertical: 14,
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
  modalTitle: { fontSize: 14.5, fontWeight: '800', color: '#0F172A' },
  modalSubtitle: { fontSize: 11.5, color: '#64748B', marginTop: 2 },
  modalCloseBtn: { padding: 6 },
  detailBody: { maxHeight: 460 },
  detailBodyContent: { padding: 16, gap: 16 },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  detailCell: {
    width: '47%',
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  detailLabel: { fontSize: 10.5, fontWeight: '600', color: '#64748B' },
  detailValue: { fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 3 },
  detailSubValue: { fontSize: 11, color: '#64748B', marginTop: 2 },
  entityIdMono: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: '#334155',
    marginTop: 4,
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
  },
  changesSection: { gap: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0', paddingTop: 12 },
  changesHeading: { fontSize: 13.5, fontWeight: '800', color: '#0F172A' },
  diffBlock: { gap: 5 },
  diffLabel: { fontSize: 10.5, fontWeight: '700', color: '#64748B', letterSpacing: 0.6 },
  jsonBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 10,
    maxHeight: 180,
  },
  jsonBoxAfter: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  jsonText: { fontSize: 11, fontFamily: 'monospace', color: '#1E293B' },
  modalFooter: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  closeModalBtn: {
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  closeModalBtnText: { fontSize: 13, fontWeight: '700', color: '#334155' },

  // Picker Sheet
  pickerBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15, 23, 42, 0.5)' },
  pickerSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '55%',
    ...SHADOWS.lg,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  pickerTitle: { fontSize: 14.5, fontWeight: '800', color: '#0F172A' },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  pickerOptionActive: { backgroundColor: '#EEF2FF' },
  pickerOptionText: { fontSize: 13.5, color: '#1E293B' },
  pickerOptionTextActive: { fontWeight: '700', color: '#4338CA' },
});
