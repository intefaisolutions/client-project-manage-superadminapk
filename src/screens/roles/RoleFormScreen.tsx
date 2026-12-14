import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import {
  APP_MODULE_PERMISSIONS,
  extractPermissionCodes,
  formatActionLabel,
  formatPermissionsForPayload,
  rolesService,
} from '../../api/roles.service';
import { AppIcon } from '../../components/AppIcon';
import { SHADOWS } from '../../constants/theme';

export default function RoleFormScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'RoleForm'>>();
  const roleId = route.params?.roleId;
  const isEditing = Boolean(roleId);

  const [loadingRole, setLoadingRole] = useState(Boolean(roleId));
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [nameError, setNameError] = useState('');

  const [permSearch, setPermSearch] = useState('');
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});

  // Total available permissions
  const allPermissionCodes = useMemo(() => {
    const codes: string[] = [];
    for (const mod of APP_MODULE_PERMISSIONS) {
      for (const act of mod.actions) {
        codes.push(`${mod.module}.${act}`);
      }
    }
    return codes;
  }, []);

  useEffect(() => {
    if (!roleId) return;
    let mounted = true;
    const load = async () => {
      setLoadingRole(true);
      try {
        const data = await rolesService.getRoleById(roleId);
        if (!mounted) return;
        setName(data.name || '');
        setDescription(data.description || '');
        setStatus(data.status || 'ACTIVE');
        setSelectedCodes(extractPermissionCodes(data));
      } catch (err: any) {
        Alert.alert('Error', err?.message || 'Failed to load role details.');
        navigation.goBack();
      } finally {
        if (mounted) setLoadingRole(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [roleId, navigation]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      navigation.goBack();
      return true;
    });
    return () => sub.remove();
  }, [navigation]);

  const filteredModules = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    if (!q) return APP_MODULE_PERMISSIONS;
    return APP_MODULE_PERMISSIONS.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.module.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
    );
  }, [permSearch]);

  const togglePermission = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const selectAllInModule = (mod: string, actions: string[]) => {
    const modCodes = actions.map((a) => `${mod}.${a}`);
    setSelectedCodes((prev) => Array.from(new Set([...prev, ...modCodes])));
  };

  const clearAllInModule = (mod: string, actions: string[]) => {
    const modSet = new Set(actions.map((a) => `${mod}.${a}`));
    setSelectedCodes((prev) => prev.filter((c) => !modSet.has(c)));
  };

  const selectAllGlobal = () => setSelectedCodes([...allPermissionCodes]);
  const clearAllGlobal = () => setSelectedCodes([]);

  const toggleCollapse = (mod: string) => {
    setCollapsedModules((prev) => ({ ...prev, [mod]: !prev[mod] }));
  };

  const expandAll = () => setCollapsedModules({});
  const collapseAll = () => {
    const next: Record<string, boolean> = {};
    APP_MODULE_PERMISSIONS.forEach((m) => {
      next[m.module] = true;
    });
    setCollapsedModules(next);
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setNameError('Role name is required');
      return;
    }

    setSubmitting(true);
    try {
      const formattedPermissions = formatPermissionsForPayload(selectedCodes);
      if (isEditing && roleId) {
        await rolesService.updateRole(roleId, {
          name: name.trim(),
          description: description.trim(),
          status,
          permissions: formattedPermissions,
        });
      } else {
        await rolesService.createRole({
          name: name.trim(),
          description: description.trim(),
          status,
          permissions: formattedPermissions,
        });
      }
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Unable to save role.');
    } finally {
      setSubmitting(false);
    }
  };

  const pct =
    allPermissionCodes.length > 0
      ? Math.round((selectedCodes.length / allPermissionCodes.length) * 100)
      : 0;

  if (loadingRole) {
    return (
      <View style={styles.centerBox}>
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={styles.loadingText}>Loading role configuration...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 16) }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <AppIcon name="back" size={18} color="#0F172A" />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerOverline}>ROLES & ACCESS CONTROL</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {isEditing ? `Edit: ${name || 'Role'}` : 'Create New Role'}
          </Text>
        </View>

        <View style={styles.permSummaryPill}>
          <Text style={styles.permSummaryText}>
            {selectedCodes.length}/{allPermissionCodes.length} ({pct}%)
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        {/* Section 1: Role Identification */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>ROLE IDENTIFICATION & STATUS</Text>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Role Name <Text style={styles.star}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, nameError ? styles.inputError : null]}
              placeholder="e.g. Account Manager, Content Strategist"
              placeholderTextColor="#94A3B8"
              value={name}
              onChangeText={(t) => {
                setName(t);
                if (nameError) setNameError('');
              }}
            />
            {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              placeholder="Brief summary of responsibilities and access scope..."
              placeholderTextColor="#94A3B8"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={2}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Status</Text>
            <View style={styles.statusRow}>
              <TouchableOpacity
                style={[styles.statusOpt, status === 'ACTIVE' && styles.statusOptActive]}
                onPress={() => setStatus('ACTIVE')}>
                <View
                  style={[styles.radio, status === 'ACTIVE' && styles.radioActive]}
                />
                <Text
                  style={[
                    styles.statusOptText,
                    status === 'ACTIVE' && styles.statusOptTextActive,
                  ]}>
                  Active (Assignable)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.statusOpt, status === 'INACTIVE' && styles.statusOptActive]}
                onPress={() => setStatus('INACTIVE')}>
                <View
                  style={[styles.radio, status === 'INACTIVE' && styles.radioActive]}
                />
                <Text
                  style={[
                    styles.statusOptText,
                    status === 'INACTIVE' && styles.statusOptTextActive,
                  ]}>
                  Inactive
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Section 2: Permissions Matrix */}
        <View style={styles.card}>
          <View style={styles.matrixHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>PERMISSIONS MATRIX</Text>
              <Text style={styles.sectionSub}>
                Select module-wise and action-wise access scopes
              </Text>
            </View>
          </View>

          {/* Search Modules */}
          <View style={styles.searchBox}>
            <AppIcon name="search" size={14} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Filter modules (e.g. tasks, finance, clients)..."
              placeholderTextColor="#94A3B8"
              value={permSearch}
              onChangeText={setPermSearch}
            />
            {permSearch.length > 0 && (
              <TouchableOpacity onPress={() => setPermSearch('')}>
                <AppIcon name="close" size={13} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Global Matrix Controls */}
          <View style={styles.globalActionsRow}>
            <TouchableOpacity style={styles.miniActionBtn} onPress={selectAllGlobal}>
              <Text style={styles.miniActionText}>Select All</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.miniActionBtn} onPress={clearAllGlobal}>
              <Text style={styles.miniActionText}>Clear All</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.miniActionBtn} onPress={expandAll}>
              <Text style={styles.miniActionText}>Expand</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.miniActionBtn} onPress={collapseAll}>
              <Text style={styles.miniActionText}>Collapse</Text>
            </TouchableOpacity>
          </View>

          {/* Module Accordion Cards */}
          <View style={styles.modulesList}>
            {filteredModules.map((mod) => {
              const isCollapsed = Boolean(collapsedModules[mod.module]);
              const modCodes = mod.actions.map((a) => `${mod.module}.${a}`);
              const selectedCount = modCodes.filter((c) => selectedCodes.includes(c)).length;
              const allModSelected = selectedCount === modCodes.length;

              return (
                <View key={mod.module} style={styles.moduleBox}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => toggleCollapse(mod.module)}
                    style={styles.moduleHeader}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.moduleTitleRow}>
                        <Text style={styles.moduleLabel}>{mod.label}</Text>
                        <View style={styles.modCountPill}>
                          <Text style={styles.modCountText}>
                            {selectedCount}/{modCodes.length}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.moduleDesc} numberOfLines={1}>
                        {mod.description}
                      </Text>
                    </View>
                    <AppIcon
                      name="chevron-right"
                      size={14}
                      color="#64748B"
                      style={{
                        transform: [{ rotate: isCollapsed ? '0deg' : '90deg' }],
                      }}
                    />
                  </TouchableOpacity>

                  {!isCollapsed && (
                    <View style={styles.moduleBody}>
                      <View style={styles.moduleQuickRow}>
                        <TouchableOpacity
                          onPress={() =>
                            allModSelected
                              ? clearAllInModule(mod.module, mod.actions)
                              : selectAllInModule(mod.module, mod.actions)
                          }>
                          <Text style={styles.moduleQuickText}>
                            {allModSelected ? 'Unselect Module' : 'Select All in Module'}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View style={styles.actionsWrap}>
                        {mod.actions.map((act) => {
                          const code = `${mod.module}.${act}`;
                          const checked = selectedCodes.includes(code);
                          return (
                            <TouchableOpacity
                              key={code}
                              activeOpacity={0.75}
                              onPress={() => togglePermission(code)}
                              style={[
                                styles.actionChip,
                                checked && styles.actionChipChecked,
                              ]}>
                              <View
                                style={[
                                  styles.checkbox,
                                  checked && styles.checkboxChecked,
                                ]}>
                                {checked && (
                                  <AppIcon name="check" size={10} color="#FFFFFF" />
                                )}
                              </View>
                              <Text
                                style={[
                                  styles.actionChipText,
                                  checked && styles.actionChipTextChecked,
                                ]}>
                                {formatActionLabel(act)}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Sticky Footer */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => navigation.goBack()}
          disabled={submitting}>
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.saveBtn, submitting && { opacity: 0.65 }]}
          onPress={handleSubmit}
          disabled={submitting}>
          {submitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>
              {isEditing ? 'Save Changes' : 'Create Role'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loadingText: { fontSize: 13, color: '#64748B' },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    ...SHADOWS.sm,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerOverline: { fontSize: 10, fontWeight: '700', color: '#4F46E5', letterSpacing: 0.5 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  permSummaryPill: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  permSummaryText: { fontSize: 11, fontWeight: '700', color: '#4338CA' },

  scroll: { flex: 1 },
  scrollContent: { padding: 14, gap: 14, paddingBottom: 28 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 12,
    ...SHADOWS.sm,
  },
  sectionTitle: { fontSize: 11.5, fontWeight: '800', color: '#0F172A', letterSpacing: 0.5 },
  sectionSub: { fontSize: 11.5, color: '#64748B', marginTop: 2 },
  formGroup: { gap: 5 },
  label: { fontSize: 12, fontWeight: '600', color: '#334155' },
  star: { color: '#DC2626' },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
  },
  multilineInput: { minHeight: 68 },
  inputError: { borderColor: '#DC2626' },
  errorText: { fontSize: 11, color: '#DC2626' },

  statusRow: { flexDirection: 'row', gap: 10 },
  statusOpt: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  statusOptActive: { borderColor: '#4F46E5', backgroundColor: '#EEF2FF' },
  radio: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: '#94A3B8' },
  radioActive: { borderColor: '#4F46E5', backgroundColor: '#4F46E5' },
  statusOptText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  statusOptTextActive: { color: '#4338CA', fontWeight: '700' },

  matrixHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 38,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 12.5, color: '#0F172A', paddingVertical: 0 },
  globalActionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  miniActionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  miniActionText: { fontSize: 11, fontWeight: '700', color: '#334155' },

  modulesList: { gap: 10 },
  moduleBox: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#F8FAFC',
    gap: 10,
  },
  moduleTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  moduleLabel: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  modCountPill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  modCountText: { fontSize: 10, fontWeight: '700', color: '#4338CA' },
  moduleDesc: { fontSize: 11, color: '#64748B', marginTop: 2 },
  moduleBody: { padding: 12, gap: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  moduleQuickRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  moduleQuickText: { fontSize: 11, fontWeight: '700', color: '#4F46E5' },
  actionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    minHeight: 38,
  },
  actionChipChecked: { borderColor: '#4F46E5', backgroundColor: '#EEF2FF' },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: { borderColor: '#4F46E5', backgroundColor: '#4F46E5' },
  actionChipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  actionChipTextChecked: { color: '#4338CA', fontWeight: '700' },

  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  cancelBtnText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  saveBtn: {
    flex: 1.5,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
  },
  saveBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});
