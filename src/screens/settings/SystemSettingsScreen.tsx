import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import {
  AgencyEmailAccount,
  CreateEmailAccountPayload,
  EmailAccountMetrics,
  GeneralSettingsData,
  NotificationSettingsData,
  settingsService,
  StatusConfigItem,
  TATSetting,
  UpsertStatusConfigPayload,
} from '../../api/settings.service';
import { AppIcon } from '../../components/AppIcon';
import { SuperAdminDrawer } from '../../components/drawer/SuperAdminDrawer';
import { SHADOWS } from '../../constants/theme';

type SettingsTab = 'general' | 'statuses' | 'tat' | 'notifications' | 'email';

const SETTINGS_TABS: { id: SettingsTab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'statuses', label: 'Status Config' },
  { id: 'tat', label: 'TAT Rules' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'email', label: 'Email / SMTP' },
];

const ENTITY_TYPES = ['Task', 'Content', 'Project', 'Lead'] as const;

const PRESET_COLORS = [
  '#64748B',
  '#3B82F6',
  '#8B5CF6',
  '#06B6D4',
  '#10B981',
  '#F59E0B',
  '#EC4899',
  '#EF4444',
  '#6366F1',
];

export default function SystemSettingsScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [refreshing, setRefreshing] = useState(false);
  const [banner, setBanner] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // ─── 1. General Settings State ───────────────────────────────────────────
  const [generalLoading, setGeneralLoading] = useState(true);
  const [generalSaving, setGeneralSaving] = useState(false);
  const [generalForm, setGeneralForm] = useState<GeneralSettingsData>({
    agencyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    gstNumber: '',
    address: '',
  });

  // ─── 2. Status Config State ──────────────────────────────────────────────
  const [selectedEntity, setSelectedEntity] = useState<string>('Task');
  const [statuses, setStatuses] = useState<StatusConfigItem[]>([]);
  const [statusLoading, setStatusLoading] = useState(true);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState<StatusConfigItem | null>(null);
  const [stCode, setStCode] = useState('');
  const [stLabel, setStLabel] = useState('');
  const [stColor, setStColor] = useState('#3B82F6');
  const [stOrder, setStOrder] = useState('1');
  const [stIsFinal, setStIsFinal] = useState(false);
  const [stIsActive, setStIsActive] = useState(true);
  const [stSubmitting, setStSubmitting] = useState(false);

  // ─── 3. TAT Settings State ───────────────────────────────────────────────
  const [tatList, setTatList] = useState<TATSetting[]>([]);
  const [tatLoading, setTatLoading] = useState(true);
  const [tatSaving, setTatSaving] = useState(false);
  const [newTaskType, setNewTaskType] = useState('');
  const [newTatDays, setNewTatDays] = useState('1');

  // ─── 4. Notifications State ──────────────────────────────────────────────
  const [notifLoading, setNotifLoading] = useState(true);
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifForm, setNotifForm] = useState<NotificationSettingsData>({
    emailAlerts: {
      taskAssigned: true,
      taskOverdue: true,
      shootScheduled: true,
      clientApproval: true,
    },
    inAppAlerts: {
      statusChanges: true,
      mentions: true,
      chatMessages: true,
      fileUploads: true,
    },
    frequency: 'INSTANT',
  });

  // ─── 5. Email / SMTP State ───────────────────────────────────────────────
  const [emailAccounts, setEmailAccounts] = useState<AgencyEmailAccount[]>([]);
  const [emailMetrics, setEmailMetrics] = useState<EmailAccountMetrics>({
    total: 0,
    active: 0,
    inactive: 0,
    defaultUser: null,
  });
  const [emailLoading, setEmailLoading] = useState(true);
  const [emailSearch, setEmailSearch] = useState('');
  const [debouncedEmailSearch, setDebouncedEmailSearch] = useState('');
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [editingEmail, setEditingEmail] = useState<AgencyEmailAccount | null>(null);
  const [emLabel, setEmLabel] = useState('');
  const [emHost, setEmHost] = useState('');
  const [emPort, setEmPort] = useState('587');
  const [emSecure, setEmSecure] = useState(false);
  const [emUser, setEmUser] = useState('');
  const [emPass, setEmPass] = useState('');
  const [emFrom, setEmFrom] = useState('');
  const [emIsDefault, setEmIsDefault] = useState(false);
  const [emIsActive, setEmIsActive] = useState(true);
  const [emTestRecipient, setEmTestRecipient] = useState('');
  const [emTesting, setEmTesting] = useState(false);
  const [emSubmitting, setEmSubmitting] = useState(false);
  const [emError, setEmError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedEmailSearch(emailSearch), 350);
    return () => clearTimeout(t);
  }, [emailSearch]);

  useEffect(() => {
    if (banner) {
      const t = setTimeout(() => setBanner(null), 4000);
      return () => clearTimeout(t);
    }
  }, [banner]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isEmailModalOpen) {
        if (!emSubmitting) setIsEmailModalOpen(false);
        return true;
      }
      if (isStatusModalOpen) {
        if (!stSubmitting) setIsStatusModalOpen(false);
        return true;
      }
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isEmailModalOpen, emSubmitting, isStatusModalOpen, stSubmitting, isDrawerOpen]);

  // ─── Loaders ─────────────────────────────────────────────────────────────
  const loadGeneral = useCallback(async () => {
    setGeneralLoading(true);
    try {
      const data = await settingsService.getGeneralSettings();
      setGeneralForm({
        agencyName: data.agencyName || '',
        contactPerson: data.contactPerson || '',
        email: data.email || '',
        phone: data.phone || '',
        gstNumber: data.gstNumber || '',
        address: data.address || '',
      });
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load general settings.', type: 'error' });
    } finally {
      setGeneralLoading(false);
    }
  }, []);

  const loadStatuses = useCallback(async () => {
    setStatusLoading(true);
    try {
      const data = await settingsService.getStatusConfigs(selectedEntity);
      setStatuses(data);
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load status configs.', type: 'error' });
    } finally {
      setStatusLoading(false);
    }
  }, [selectedEntity]);

  const loadTAT = useCallback(async () => {
    setTatLoading(true);
    try {
      const data = await settingsService.getTATSettings();
      setTatList(data);
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load TAT settings.', type: 'error' });
    } finally {
      setTatLoading(false);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    setNotifLoading(true);
    try {
      const data = await settingsService.getNotificationSettings();
      setNotifForm({
        emailAlerts: {
          taskAssigned: data.emailAlerts?.taskAssigned ?? true,
          taskOverdue: data.emailAlerts?.taskOverdue ?? true,
          shootScheduled: data.emailAlerts?.shootScheduled ?? true,
          clientApproval: data.emailAlerts?.clientApproval ?? true,
        },
        inAppAlerts: {
          statusChanges: data.inAppAlerts?.statusChanges ?? true,
          mentions: data.inAppAlerts?.mentions ?? true,
          chatMessages: data.inAppAlerts?.chatMessages ?? true,
          fileUploads: data.inAppAlerts?.fileUploads ?? true,
        },
        frequency: data.frequency || 'INSTANT',
      });
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load notification settings.', type: 'error' });
    } finally {
      setNotifLoading(false);
    }
  }, []);

  const loadEmailAccounts = useCallback(async () => {
    setEmailLoading(true);
    try {
      const res = await settingsService.getEmailAccounts({
        search: debouncedEmailSearch.trim() || undefined,
      });
      setEmailAccounts(res.items || []);
      setEmailMetrics(
        res.metrics || { total: 0, active: 0, inactive: 0, defaultUser: null },
      );
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load email accounts.', type: 'error' });
    } finally {
      setEmailLoading(false);
    }
  }, [debouncedEmailSearch]);

  useEffect(() => {
    if (!isFocused) return;
    if (activeTab === 'general') loadGeneral();
    else if (activeTab === 'statuses') loadStatuses();
    else if (activeTab === 'tat') loadTAT();
    else if (activeTab === 'notifications') loadNotifications();
    else if (activeTab === 'email') loadEmailAccounts();
  }, [
    isFocused,
    activeTab,
    loadGeneral,
    loadStatuses,
    loadTAT,
    loadNotifications,
    loadEmailAccounts,
  ]);

  // ─── Handlers ────────────────────────────────────────────────────────────
  const handleSaveGeneral = async () => {
    setGeneralSaving(true);
    try {
      await settingsService.updateGeneralSettings(generalForm);
      setBanner({ text: 'General agency parameters saved.', type: 'success' });
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to save general settings.', type: 'error' });
    } finally {
      setGeneralSaving(false);
    }
  };

  const handleOpenAddStatus = () => {
    setEditingStatus(null);
    setStCode('');
    setStLabel('');
    setStColor('#3B82F6');
    setStOrder(String(statuses.length + 1));
    setStIsFinal(false);
    setStIsActive(true);
    setIsStatusModalOpen(true);
  };

  const handleOpenEditStatus = (item: StatusConfigItem) => {
    setEditingStatus(item);
    setStCode(item.status || '');
    setStLabel(item.label || item.status || '');
    setStColor(item.color || '#3B82F6');
    setStOrder(String(item.order ?? 1));
    setStIsFinal(Boolean(item.isFinal));
    setStIsActive(item.isActive !== false);
    setIsStatusModalOpen(true);
  };

  const handleSaveStatus = async () => {
    if (!stCode.trim()) {
      Alert.alert('Validation', 'Status Key is required.');
      return;
    }
    const payload: UpsertStatusConfigPayload = {
      entityType: selectedEntity,
      status: stCode.trim(),
      label: stLabel.trim() || stCode.trim(),
      color: stColor,
      order: parseInt(stOrder, 10) || 1,
      isFinal: stIsFinal,
      isActive: stIsActive,
    };

    setStSubmitting(true);
    try {
      await settingsService.upsertStatusConfig(payload);
      setBanner({ text: `Status "${payload.label}" saved.`, type: 'success' });
      setIsStatusModalOpen(false);
      await loadStatuses();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save status config.');
    } finally {
      setStSubmitting(false);
    }
  };

  const handleDeleteStatus = (item: StatusConfigItem) => {
    Alert.alert(
      'Delete Status',
      `Delete "${item.label || item.status}" from ${selectedEntity}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await settingsService.deleteStatusConfig(item._id);
              setBanner({ text: 'Status deleted.', type: 'success' });
              await loadStatuses();
            } catch (err: any) {
              setBanner({ text: err?.message || 'Failed to delete status.', type: 'error' });
            }
          },
        },
      ],
    );
  };

  const handleAddTatItem = () => {
    if (!newTaskType.trim()) return;
    const days = Math.max(1, parseInt(newTatDays, 10) || 1);
    setTatList((prev) => [
      ...prev,
      { id: `tat_${Date.now()}`, taskType: newTaskType.trim(), days },
    ]);
    setNewTaskType('');
    setNewTatDays('1');
  };

  const handleSaveTAT = async () => {
    setTatSaving(true);
    try {
      await settingsService.updateTATSettings(tatList);
      setBanner({ text: 'Turnaround times saved successfully.', type: 'success' });
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to save TAT settings.', type: 'error' });
    } finally {
      setTatSaving(false);
    }
  };

  const handleSaveNotifications = async () => {
    setNotifSaving(true);
    try {
      await settingsService.updateNotificationSettings(notifForm);
      setBanner({ text: 'Notification preferences saved.', type: 'success' });
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to save notification settings.', type: 'error' });
    } finally {
      setNotifSaving(false);
    }
  };

  const handleOpenAddEmail = () => {
    setEditingEmail(null);
    setEmLabel('');
    setEmHost('');
    setEmPort('587');
    setEmSecure(false);
    setEmUser('');
    setEmPass('');
    setEmFrom('');
    setEmIsDefault(false);
    setEmIsActive(true);
    setEmTestRecipient('');
    setEmError(null);
    setIsEmailModalOpen(true);
  };

  const handleOpenEditEmail = (acc: AgencyEmailAccount) => {
    setEditingEmail(acc);
    setEmLabel(acc.label || '');
    setEmHost(acc.host || '');
    setEmPort(String(acc.port || 587));
    setEmSecure(Boolean(acc.secure));
    setEmUser(acc.user || '');
    setEmPass(acc.pass || '');
    setEmFrom(acc.from || '');
    setEmIsDefault(Boolean(acc.isDefault));
    setEmIsActive(acc.isActive !== false);
    setEmTestRecipient('');
    setEmError(null);
    setIsEmailModalOpen(true);
  };

  const handleTestSmtp = async () => {
    if (!emHost.trim() || !emUser.trim()) {
      setEmError('Host and Username are required to test SMTP.');
      return;
    }
    setEmTesting(true);
    setEmError(null);
    try {
      const res = await settingsService.testEmailSettings({
        host: emHost.trim(),
        port: parseInt(emPort, 10) || 587,
        secure: emSecure,
        user: emUser.trim(),
        pass: emPass,
        from: emFrom.trim() || emUser.trim(),
        testRecipientEmail: emTestRecipient.trim() || undefined,
      });
      if (res.verified || res.success) {
        Alert.alert('SMTP Verified', res.message || 'SMTP connection successful!');
      } else {
        setEmError(res.message || res.error || 'SMTP verification failed.');
      }
    } catch (err: any) {
      setEmError(err?.message || 'SMTP test failed.');
    } finally {
      setEmTesting(false);
    }
  };

  const handleSaveEmailAccount = async () => {
    if (!emHost.trim() || !emUser.trim() || !emFrom.trim()) {
      setEmError('SMTP Host, Username, and From Address are required.');
      return;
    }
    if (!editingEmail && !emPass) {
      setEmError('Password / App Password is required.');
      return;
    }

    const payload: CreateEmailAccountPayload = {
      label: emLabel.trim() || undefined,
      host: emHost.trim(),
      port: parseInt(emPort, 10) || 587,
      secure: emSecure,
      user: emUser.trim(),
      pass: emPass,
      from: emFrom.trim(),
      isDefault: emIsDefault,
      isActive: emIsActive,
    };

    setEmSubmitting(true);
    setEmError(null);
    try {
      if (editingEmail?._id) {
        const updatePayload: Partial<CreateEmailAccountPayload> = { ...payload };
        if (!emPass) delete updatePayload.pass;
        await settingsService.updateEmailAccount(editingEmail._id, updatePayload);
        setBanner({ text: 'Email account updated.', type: 'success' });
      } else {
        await settingsService.createEmailAccount(payload);
        setBanner({ text: 'Email account added.', type: 'success' });
      }
      setIsEmailModalOpen(false);
      await loadEmailAccounts();
    } catch (err: any) {
      setEmError(err?.message || 'Failed to save email account.');
    } finally {
      setEmSubmitting(false);
    }
  };

  const handleSetDefaultEmail = async (id: string) => {
    try {
      await settingsService.setDefaultEmailAccount(id);
      setBanner({ text: 'Default sender account updated.', type: 'success' });
      await loadEmailAccounts();
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to set default account.', type: 'error' });
    }
  };

  const handleToggleEmail = async (id: string) => {
    try {
      await settingsService.toggleEmailAccountActive(id);
      setBanner({ text: 'Email account status updated.', type: 'success' });
      await loadEmailAccounts();
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to toggle email account.', type: 'error' });
    }
  };

  const handleDeleteEmail = (acc: AgencyEmailAccount) => {
    if (!acc._id) return;
    Alert.alert('Delete Email Account', `Delete "${acc.label || acc.user}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await settingsService.deleteEmailAccount(acc._id!);
            setBanner({ text: 'Email account deleted.', type: 'success' });
            await loadEmailAccounts();
          } catch (err: any) {
            setBanner({ text: err?.message || 'Failed to delete email account.', type: 'error' });
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setIsDrawerOpen(true)}>
          <AppIcon name="menu" size={22} color="#0F172A" />
        </TouchableOpacity>
        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle} numberOfLines={1}>
            System Settings
          </Text>
          <Text style={styles.topSubtitle} numberOfLines={1}>
            Platform parameters, statuses, TAT & SMTP
          </Text>
        </View>
      </View>

      {/* Sub-Tabs */}
      <View style={styles.tabsBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScroll}>
          {SETTINGS_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setActiveTab(tab.id)}>
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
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

      {/* Content */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 16 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                try {
                  if (activeTab === 'general') await loadGeneral();
                  else if (activeTab === 'statuses') await loadStatuses();
                  else if (activeTab === 'tat') await loadTAT();
                  else if (activeTab === 'notifications') await loadNotifications();
                  else await loadEmailAccounts();
                } finally {
                  setRefreshing(false);
                }
              }}
              colors={['#4F46E5']}
            />
          }>
          {/* ─── TAB 1: GENERAL ──────────────────────────────────────────── */}
          {activeTab === 'general' &&
            (generalLoading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color="#4F46E5" />
                <Text style={styles.loadingText}>Loading general parameters...</Text>
              </View>
            ) : (
              <View style={[styles.card, SHADOWS.sm]}>
                <Text style={styles.cardHeading}>Agency Operating Parameters</Text>
                <Text style={styles.cardSubheading}>
                  Primary identity, tax registration, and contact details.
                </Text>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>AGENCY / COMPANY NAME</Text>
                  <TextInput
                    value={generalForm.agencyName}
                    onChangeText={(v) => setGeneralForm((p) => ({ ...p, agencyName: v }))}
                    placeholder="IntefAI Digital Agency"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>CONTACT PERSON</Text>
                  <TextInput
                    value={generalForm.contactPerson}
                    onChangeText={(v) => setGeneralForm((p) => ({ ...p, contactPerson: v }))}
                    placeholder="Primary admin name"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>OFFICIAL EMAIL</Text>
                  <TextInput
                    value={generalForm.email}
                    onChangeText={(v) => setGeneralForm((p) => ({ ...p, email: v }))}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="admin@agency.com"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>PHONE NUMBER</Text>
                  <TextInput
                    value={generalForm.phone}
                    onChangeText={(v) => setGeneralForm((p) => ({ ...p, phone: v }))}
                    keyboardType="phone-pad"
                    placeholder="+91 9876543210"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>GST NUMBER</Text>
                  <TextInput
                    value={generalForm.gstNumber}
                    onChangeText={(v) => setGeneralForm((p) => ({ ...p, gstNumber: v }))}
                    autoCapitalize="characters"
                    placeholder="22AAAAA0000A1Z5"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>REGISTERED ADDRESS</Text>
                  <TextInput
                    value={generalForm.address}
                    onChangeText={(v) => setGeneralForm((p) => ({ ...p, address: v }))}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                    placeholder="Full office address..."
                    placeholderTextColor="#94A3B8"
                    style={[styles.input, styles.textArea]}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, generalSaving && { opacity: 0.65 }]}
                  disabled={generalSaving}
                  onPress={handleSaveGeneral}>
                  {generalSaving && <ActivityIndicator size="small" color="#FFFFFF" />}
                  <Text style={styles.primaryBtnText}>Save Parameters</Text>
                </TouchableOpacity>
              </View>
            ))}

          {/* ─── TAB 2: STATUS CONFIG ────────────────────────────────────── */}
          {activeTab === 'statuses' && (
            <View style={{ gap: 12 }}>
              <View style={styles.entityRow}>
                {ENTITY_TYPES.map((entity) => {
                  const active = selectedEntity === entity;
                  return (
                    <TouchableOpacity
                      key={entity}
                      style={[styles.entityChip, active && styles.entityChipActive]}
                      onPress={() => setSelectedEntity(entity)}>
                      <Text
                        style={[
                          styles.entityChipText,
                          active && styles.entityChipTextActive,
                        ]}>
                        {entity}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionCountText}>
                  {statuses.length} stage(s) for {selectedEntity}
                </Text>
                <TouchableOpacity
                  style={styles.smallPrimaryBtn}
                  onPress={handleOpenAddStatus}>
                  <AppIcon name="plus" size={14} color="#FFFFFF" />
                  <Text style={styles.smallPrimaryBtnText}>Add Status</Text>
                </TouchableOpacity>
              </View>

              {statusLoading ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator size="large" color="#4F46E5" />
                </View>
              ) : statuses.length === 0 ? (
                <View style={[styles.card, styles.centerBox]}>
                  <Text style={styles.loadingText}>
                    No custom statuses configured for {selectedEntity}.
                  </Text>
                </View>
              ) : (
                statuses.map((item) => (
                  <View key={item._id} style={[styles.card, SHADOWS.sm]}>
                    <View style={styles.statusRowTop}>
                      <View style={styles.statusTitleWrap}>
                        <View
                          style={[
                            styles.colorDot,
                            { backgroundColor: item.color || '#3B82F6' },
                          ]}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemTitle}>
                            {item.label || item.status}
                          </Text>
                          <Text style={styles.itemSub}>
                            Key: {item.status} • Order #{item.order}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.badgeRow}>
                        {item.isFinal && (
                          <View style={styles.finalBadge}>
                            <Text style={styles.finalBadgeText}>Final</Text>
                          </View>
                        )}
                        <View
                          style={[
                            styles.activeBadge,
                            {
                              backgroundColor: item.isActive ? '#ECFDF5' : '#FEF2F2',
                            },
                          ]}>
                          <Text
                            style={[
                              styles.activeBadgeText,
                              { color: item.isActive ? '#047857' : '#B91C1C' },
                            ]}>
                            {item.isActive ? 'Active' : 'Inactive'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.cardActions}>
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => handleOpenEditStatus(item)}>
                        <AppIcon name="edit" size={15} color="#4F46E5" />
                        <Text style={[styles.actionText, { color: '#4F46E5' }]}>
                          Edit
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => handleDeleteStatus(item)}>
                        <AppIcon name="trash" size={15} color="#DC2626" />
                        <Text style={[styles.actionText, { color: '#DC2626' }]}>
                          Delete
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {/* ─── TAB 3: TAT RULES ────────────────────────────────────────── */}
          {activeTab === 'tat' &&
            (tatLoading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color="#4F46E5" />
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                <View style={[styles.card, SHADOWS.sm]}>
                  <Text style={styles.cardHeading}>Add Deliverable TAT Rule</Text>
                  <View style={styles.tatAddRow}>
                    <TextInput
                      value={newTaskType}
                      onChangeText={setNewTaskType}
                      placeholder="Task type (e.g. Reel Edit)"
                      placeholderTextColor="#94A3B8"
                      style={[styles.input, { flex: 1 }]}
                    />
                    <TextInput
                      value={newTatDays}
                      onChangeText={(t) => setNewTatDays(t.replace(/[^0-9]/g, ''))}
                      keyboardType="number-pad"
                      placeholder="Days"
                      placeholderTextColor="#94A3B8"
                      style={[styles.input, { width: 70, textAlign: 'center' }]}
                    />
                    <TouchableOpacity
                      style={styles.tatAddBtn}
                      onPress={handleAddTatItem}>
                      <AppIcon name="plus" size={18} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={[styles.card, SHADOWS.sm]}>
                  <Text style={styles.cardHeading}>Turnaround Benchmarks</Text>
                  {tatList.length === 0 ? (
                    <Text style={styles.loadingText}>
                      No TAT rules configured yet. Add one above.
                    </Text>
                  ) : (
                    tatList.map((item) => (
                      <View key={item.id} style={styles.tatRow}>
                        <Text style={styles.tatTaskType} numberOfLines={1}>
                          {item.taskType}
                        </Text>
                        <View style={styles.tatRight}>
                          <TextInput
                            value={String(item.days)}
                            onChangeText={(val) => {
                              const days = Math.max(0, parseInt(val, 10) || 0);
                              setTatList((prev) =>
                                prev.map((s) =>
                                  s.id === item.id ? { ...s, days } : s,
                                ),
                              );
                            }}
                            keyboardType="number-pad"
                            style={styles.tatDaysInput}
                          />
                          <Text style={styles.tatDaysUnit}>days</Text>
                          <TouchableOpacity
                            style={styles.tatDelBtn}
                            onPress={() =>
                              setTatList((prev) =>
                                prev.filter((s) => s.id !== item.id),
                              )
                            }>
                            <AppIcon name="trash" size={16} color="#DC2626" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))
                  )}

                  <TouchableOpacity
                    style={[
                      styles.primaryBtn,
                      { marginTop: 14 },
                      tatSaving && { opacity: 0.65 },
                    ]}
                    disabled={tatSaving}
                    onPress={handleSaveTAT}>
                    {tatSaving && <ActivityIndicator size="small" color="#FFFFFF" />}
                    <Text style={styles.primaryBtnText}>Save TAT Settings</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

          {/* ─── TAB 4: NOTIFICATIONS ────────────────────────────────────── */}
          {activeTab === 'notifications' &&
            (notifLoading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color="#4F46E5" />
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                <View style={[styles.card, SHADOWS.sm]}>
                  <Text style={styles.cardHeading}>Email Alerts</Text>
                  {(
                    [
                      ['taskAssigned', 'Task Assigned'],
                      ['taskOverdue', 'Task Overdue'],
                      ['shootScheduled', 'Shoot Scheduled'],
                      ['clientApproval', 'Client Approval'],
                    ] as const
                  ).map(([key, label]) => (
                    <View key={key} style={styles.switchRow}>
                      <Text style={styles.switchLabel}>{label}</Text>
                      <Switch
                        value={Boolean(notifForm.emailAlerts?.[key])}
                        onValueChange={(val) =>
                          setNotifForm((p) => ({
                            ...p,
                            emailAlerts: { ...p.emailAlerts, [key]: val },
                          }))
                        }
                        trackColor={{ false: '#CBD5E1', true: '#A5B4FC' }}
                        thumbColor={
                          notifForm.emailAlerts?.[key] ? '#4F46E5' : '#F8FAFC'
                        }
                      />
                    </View>
                  ))}
                </View>

                <View style={[styles.card, SHADOWS.sm]}>
                  <Text style={styles.cardHeading}>In-App Alerts</Text>
                  {(
                    [
                      ['statusChanges', 'Status Changes'],
                      ['mentions', 'Team Mentions (@)'],
                      ['chatMessages', 'Chat Messages'],
                      ['fileUploads', 'Client File Uploads'],
                    ] as const
                  ).map(([key, label]) => (
                    <View key={key} style={styles.switchRow}>
                      <Text style={styles.switchLabel}>{label}</Text>
                      <Switch
                        value={Boolean(notifForm.inAppAlerts?.[key])}
                        onValueChange={(val) =>
                          setNotifForm((p) => ({
                            ...p,
                            inAppAlerts: { ...p.inAppAlerts, [key]: val },
                          }))
                        }
                        trackColor={{ false: '#CBD5E1', true: '#A5B4FC' }}
                        thumbColor={
                          notifForm.inAppAlerts?.[key] ? '#4F46E5' : '#F8FAFC'
                        }
                      />
                    </View>
                  ))}
                </View>

                <View style={[styles.card, SHADOWS.sm]}>
                  <Text style={styles.cardHeading}>Dispatch Frequency</Text>
                  <View style={styles.freqRow}>
                    {(['INSTANT', 'DAILY_DIGEST', 'OFF'] as const).map((freq) => {
                      const active = notifForm.frequency === freq;
                      return (
                        <TouchableOpacity
                          key={freq}
                          style={[styles.freqPill, active && styles.freqPillActive]}
                          onPress={() =>
                            setNotifForm((p) => ({ ...p, frequency: freq }))
                          }>
                          <Text
                            style={[
                              styles.freqText,
                              active && styles.freqTextActive,
                            ]}>
                            {freq === 'INSTANT'
                              ? 'Instant'
                              : freq === 'DAILY_DIGEST'
                                ? 'Daily Digest'
                                : 'Off'}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.primaryBtn,
                      { marginTop: 16 },
                      notifSaving && { opacity: 0.65 },
                    ]}
                    disabled={notifSaving}
                    onPress={handleSaveNotifications}>
                    {notifSaving && (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    )}
                    <Text style={styles.primaryBtnText}>
                      Save Notification Settings
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

          {/* ─── TAB 5: EMAIL / SMTP ─────────────────────────────────────── */}
          {activeTab === 'email' && (
            <View style={{ gap: 12 }}>
              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>TOTAL</Text>
                  <Text style={styles.statValue}>{emailMetrics.total}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={[styles.statLabel, { color: '#059669' }]}>
                    ACTIVE
                  </Text>
                  <Text style={[styles.statValue, { color: '#059669' }]}>
                    {emailMetrics.active}
                  </Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>INACTIVE</Text>
                  <Text style={styles.statValue}>{emailMetrics.inactive}</Text>
                </View>
              </View>

              <View style={styles.emailTopRow}>
                <View style={styles.searchBox}>
                  <AppIcon name="search" size={16} color="#94A3B8" />
                  <TextInput
                    value={emailSearch}
                    onChangeText={setEmailSearch}
                    placeholder="Search SMTP accounts..."
                    placeholderTextColor="#94A3B8"
                    style={styles.searchInput}
                  />
                </View>
                <TouchableOpacity
                  style={styles.smallPrimaryBtn}
                  onPress={handleOpenAddEmail}>
                  <AppIcon name="plus" size={14} color="#FFFFFF" />
                  <Text style={styles.smallPrimaryBtnText}>Add SMTP</Text>
                </TouchableOpacity>
              </View>

              {emailLoading ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator size="large" color="#4F46E5" />
                </View>
              ) : emailAccounts.length === 0 ? (
                <View style={[styles.card, styles.centerBox]}>
                  <Text style={styles.loadingText}>
                    No outgoing SMTP accounts configured.
                  </Text>
                </View>
              ) : (
                emailAccounts.map((acc) => (
                  <View key={acc._id} style={[styles.card, SHADOWS.sm]}>
                    <View style={styles.statusRowTop}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.emailTitleRow}>
                          <Text style={styles.itemTitle} numberOfLines={1}>
                            {acc.label || acc.user}
                          </Text>
                          {acc.isDefault && (
                            <View style={styles.defaultBadge}>
                              <Text style={styles.defaultBadgeText}>Default</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.itemSub} numberOfLines={1}>
                          {acc.host}:{acc.port} • {acc.from}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.activeBadge,
                          {
                            backgroundColor: acc.isActive ? '#ECFDF5' : '#FEF2F2',
                          },
                        ]}>
                        <Text
                          style={[
                            styles.activeBadgeText,
                            { color: acc.isActive ? '#047857' : '#B91C1C' },
                          ]}>
                          {acc.isActive ? 'Active' : 'Inactive'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardActions}>
                      {!acc.isDefault && acc._id && (
                        <TouchableOpacity
                          style={styles.actionBtn}
                          onPress={() => handleSetDefaultEmail(acc._id!)}>
                          <AppIcon name="check" size={14} color="#0284C7" />
                          <Text style={[styles.actionText, { color: '#0284C7' }]}>
                            Set Default
                          </Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => handleOpenEditEmail(acc)}>
                        <AppIcon name="edit" size={14} color="#4F46E5" />
                        <Text style={[styles.actionText, { color: '#4F46E5' }]}>
                          Edit
                        </Text>
                      </TouchableOpacity>
                      {acc._id && (
                        <TouchableOpacity
                          style={styles.actionBtn}
                          onPress={() => handleToggleEmail(acc._id!)}>
                          <AppIcon
                            name="power"
                            size={14}
                            color={acc.isActive ? '#D97706' : '#059669'}
                          />
                          <Text
                            style={[
                              styles.actionText,
                              { color: acc.isActive ? '#D97706' : '#059669' },
                            ]}>
                            {acc.isActive ? 'Disable' : 'Enable'}
                          </Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => handleDeleteEmail(acc)}>
                        <AppIcon name="trash" size={14} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ─── Status Add/Edit Modal ───────────────────────────────────────── */}
      <Modal
        visible={isStatusModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!stSubmitting) setIsStatusModalOpen(false);
        }}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback
            onPress={() => {
              if (!stSubmitting) setIsStatusModalOpen(false);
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
              <Text style={styles.sheetTitle}>
                {editingStatus ? 'Edit Status Stage' : `Add ${selectedEntity} Status`}
              </Text>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsStatusModalOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled">
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>STATUS KEY *</Text>
                <TextInput
                  value={stCode}
                  onChangeText={setStCode}
                  editable={!editingStatus}
                  placeholder="e.g. IN_REVIEW"
                  placeholderTextColor="#94A3B8"
                  style={[
                    styles.input,
                    editingStatus && { backgroundColor: '#F1F5F9', color: '#64748B' },
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>DISPLAY LABEL</Text>
                <TextInput
                  value={stLabel}
                  onChangeText={setStLabel}
                  placeholder="e.g. In Review"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>BADGE COLOR</Text>
                <View style={styles.colorGrid}>
                  {PRESET_COLORS.map((hex) => (
                    <TouchableOpacity
                      key={hex}
                      style={[
                        styles.colorOption,
                        { backgroundColor: hex },
                        stColor === hex && styles.colorOptionSelected,
                      ]}
                      onPress={() => setStColor(hex)}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>SORT ORDER</Text>
                <TextInput
                  value={stOrder}
                  onChangeText={(t) => setStOrder(t.replace(/[^0-9]/g, ''))}
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Final Stage (Completed)</Text>
                <Switch value={stIsFinal} onValueChange={setStIsFinal} />
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Active</Text>
                <Switch value={stIsActive} onValueChange={setStIsActive} />
              </View>
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setIsStatusModalOpen(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, stSubmitting && { opacity: 0.65 }]}
                disabled={stSubmitting}
                onPress={handleSaveStatus}>
                {stSubmitting && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text style={styles.submitBtnText}>Save Status</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─── Email Account Add/Edit Modal ────────────────────────────────── */}
      <Modal
        visible={isEmailModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!emSubmitting) setIsEmailModalOpen(false);
        }}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback
            onPress={() => {
              if (!emSubmitting) setIsEmailModalOpen(false);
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
              <Text style={styles.sheetTitle}>
                {editingEmail ? 'Edit SMTP Account' : 'Add SMTP Account'}
              </Text>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsEmailModalOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled">
              {emError && (
                <View style={styles.formErrorBox}>
                  <AppIcon name="alert" size={16} color="#DC2626" />
                  <Text style={styles.formErrorText}>{emError}</Text>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>ACCOUNT LABEL</Text>
                <TextInput
                  value={emLabel}
                  onChangeText={setEmLabel}
                  placeholder="e.g. Primary Support Mailer"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.label}>SMTP HOST *</Text>
                  <TextInput
                    value={emHost}
                    onChangeText={setEmHost}
                    autoCapitalize="none"
                    placeholder="smtp.gmail.com"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>PORT *</Text>
                  <TextInput
                    value={emPort}
                    onChangeText={(t) => setEmPort(t.replace(/[^0-9]/g, ''))}
                    keyboardType="number-pad"
                    placeholder="587"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>SMTP USERNAME *</Text>
                <TextInput
                  value={emUser}
                  onChangeText={setEmUser}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="notifications@agency.com"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  PASSWORD {editingEmail ? '(LEAVE BLANK TO KEEP)' : '*'}
                </Text>
                <TextInput
                  value={emPass}
                  onChangeText={setEmPass}
                  secureTextEntry
                  placeholder="App password / SMTP secret"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>FROM ADDRESS *</Text>
                <TextInput
                  value={emFrom}
                  onChangeText={setEmFrom}
                  autoCapitalize="none"
                  placeholder="Agency Console <no-reply@agency.com>"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Use SSL / TLS (Secure)</Text>
                <Switch value={emSecure} onValueChange={setEmSecure} />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Set as Default Sender</Text>
                <Switch value={emIsDefault} onValueChange={setEmIsDefault} />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Active</Text>
                <Switch value={emIsActive} onValueChange={setEmIsActive} />
              </View>

              <View style={[styles.fieldGroup, { marginTop: 12 }]}>
                <Text style={styles.label}>TEST RECIPIENT EMAIL (OPTIONAL)</Text>
                <View style={styles.tatAddRow}>
                  <TextInput
                    value={emTestRecipient}
                    onChangeText={setEmTestRecipient}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="test@example.com"
                    placeholderTextColor="#94A3B8"
                    style={[styles.input, { flex: 1 }]}
                  />
                  <TouchableOpacity
                    style={styles.testSmtpBtn}
                    disabled={emTesting}
                    onPress={handleTestSmtp}>
                    {emTesting ? (
                      <ActivityIndicator size="small" color="#4F46E5" />
                    ) : (
                      <Text style={styles.testSmtpText}>Test</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setIsEmailModalOpen(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, emSubmitting && { opacity: 0.65 }]}
                disabled={emSubmitting}
                onPress={handleSaveEmailAccount}>
                {emSubmitting && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text style={styles.submitBtnText}>Save Account</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Drawer */}
      <SuperAdminDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="SystemSettings"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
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
  topTitleWrap: { flex: 1 },
  topTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  topSubtitle: { fontSize: 12, color: '#64748B', marginTop: 1 },
  tabsBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tabsScroll: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  tabPill: {
    paddingHorizontal: 16,
    minHeight: 38,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: { backgroundColor: '#4F46E5' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  tabTextActive: { color: '#FFFFFF', fontWeight: '700' },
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
  bannerSuccess: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  bannerError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '600' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  centerBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  loadingText: { fontSize: 13, color: '#64748B', marginTop: 8, textAlign: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
  },
  cardHeading: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  cardSubheading: { fontSize: 12, color: '#64748B', marginBottom: 14 },
  fieldGroup: { marginBottom: 14 },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 46,
  },
  textArea: { minHeight: 84 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#4F46E5',
    minHeight: 48,
    borderRadius: 12,
    marginTop: 4,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  entityRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  entityChip: {
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  entityChipActive: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5' },
  entityChipText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  entityChipTextActive: { color: '#4F46E5', fontWeight: '700' },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionCountText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  smallPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#4F46E5',
    paddingHorizontal: 14,
    minHeight: 40,
    borderRadius: 10,
  },
  smallPrimaryBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  statusRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  statusTitleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  colorDot: { width: 14, height: 14, borderRadius: 7 },
  itemTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  itemSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  finalBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  finalBadgeText: { fontSize: 10, fontWeight: '700', color: '#4F46E5' },
  activeBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 12 },
  activeBadgeText: { fontSize: 11, fontWeight: '700' },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 16,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 38 },
  actionText: { fontSize: 12, fontWeight: '600' },
  tatAddRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  tatAddBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  tatTaskType: { flex: 1, fontSize: 14, fontWeight: '600', color: '#0F172A' },
  tatRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tatDaysInput: {
    width: 56,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  tatDaysUnit: { fontSize: 12, color: '#64748B' },
  tatDelBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  switchLabel: { fontSize: 14, fontWeight: '600', color: '#1E293B', flex: 1 },
  freqRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  freqPill: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  freqPillActive: { backgroundColor: '#4F46E5' },
  freqText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  freqTextActive: { color: '#FFFFFF', fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
  },
  statLabel: { fontSize: 10, fontWeight: '700', color: '#64748B', letterSpacing: 0.6 },
  statValue: { fontSize: 20, fontWeight: '800', color: '#0F172A', marginTop: 4 },
  emailTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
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
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A', paddingVertical: 8 },
  emailTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  defaultBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  defaultBadgeText: { fontSize: 10, fontWeight: '700', color: '#4F46E5' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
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
  },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  sheetBody: { paddingHorizontal: 20, paddingTop: 14 },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorOption: { width: 32, height: 32, borderRadius: 16 },
  colorOptionSelected: { borderWidth: 3, borderColor: '#0F172A' },
  twoCol: { flexDirection: 'row', gap: 10, marginBottom: 14 },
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
  formErrorText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#B91C1C' },
  testSmtpBtn: {
    paddingHorizontal: 16,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  testSmtpText: { fontSize: 13, fontWeight: '700', color: '#4F46E5' },
  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cancelBtn: {
    paddingHorizontal: 18,
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: '#475569' },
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
  submitBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});
