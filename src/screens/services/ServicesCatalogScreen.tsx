import React, { useCallback, useEffect, useState } from 'react';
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
  CreateServiceCategoryPayload,
  formatINR,
  ServiceCategoryData,
  ServiceCategoryListMeta,
  ServiceCategoryStatus,
  ServiceMaster,
  servicesCatalogService,
} from '../../api/servicesCatalog.service';
import { AppIcon } from '../../components/AppIcon';
import { SuperAdminDrawer } from '../../components/drawer/SuperAdminDrawer';
import { SHADOWS } from '../../constants/theme';

type CatalogTab = 'services' | 'categories';

const SERVICE_STATUS_TABS = ['All', 'Active', 'Inactive'] as const;
const CATEGORY_STATUS_TABS = ['All', 'ACTIVE', 'INACTIVE'] as const;

export default function ServicesCatalogScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<CatalogTab>('services');
  const [banner, setBanner] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // ─── Services Master State ───────────────────────────────────────────────
  const [services, setServices] = useState<ServiceMaster[]>([]);
  const [allCategories, setAllCategories] = useState<ServiceCategoryData[]>([]);
  const [svcLoading, setSvcLoading] = useState(true);
  const [svcRefreshing, setSvcRefreshing] = useState(false);
  const [svcError, setSvcError] = useState<string | null>(null);
  const [svcSearch, setSvcSearch] = useState('');
  const [debouncedSvcSearch, setDebouncedSvcSearch] = useState('');
  const [svcCategoryFilter, setSvcCategoryFilter] = useState('');
  const [svcStatusFilter, setSvcStatusFilter] =
    useState<(typeof SERVICE_STATUS_TABS)[number]>('All');
  const [svcPage, setSvcPage] = useState(1);
  const [svcTotal, setSvcTotal] = useState(0);
  const limit = 10;

  // Service Details Modal
  const [isSvcDetailOpen, setIsSvcDetailOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<ServiceMaster | null>(null);

  // ─── Service Categories State ────────────────────────────────────────────
  const [categories, setCategories] = useState<ServiceCategoryData[]>([]);
  const [catMeta, setCatMeta] = useState<ServiceCategoryListMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    totalCategories: 0,
    activeCategories: 0,
    totalLinkedServices: 0,
  });
  const [catLoading, setCatLoading] = useState(true);
  const [catRefreshing, setCatRefreshing] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);
  const [catSearch, setCatSearch] = useState('');
  const [debouncedCatSearch, setDebouncedCatSearch] = useState('');
  const [catStatusFilter, setCatStatusFilter] =
    useState<(typeof CATEGORY_STATUS_TABS)[number]>('All');
  const [catPage, setCatPage] = useState(1);
  const [catTotal, setCatTotal] = useState(0);

  // Category Create/Edit Modal
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ServiceCategoryData | null>(null);
  const [catName, setCatName] = useState('');
  const [catShortDesc, setCatShortDesc] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSortOrder, setCatSortOrder] = useState('0');
  const [catStatus, setCatStatus] = useState<ServiceCategoryStatus>('ACTIVE');
  const [catFormError, setCatFormError] = useState<string | null>(null);
  const [catSubmitting, setCatSubmitting] = useState(false);

  // Debounce searches
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSvcSearch(svcSearch);
      setSvcPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [svcSearch]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedCatSearch(catSearch);
      setCatPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [catSearch]);

  useEffect(() => {
    if (banner) {
      const t = setTimeout(() => setBanner(null), 4000);
      return () => clearTimeout(t);
    }
  }, [banner]);

  // Android BackHandler
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isCatModalOpen) {
        if (!catSubmitting) setIsCatModalOpen(false);
        return true;
      }
      if (isSvcDetailOpen) {
        setIsSvcDetailOpen(false);
        return true;
      }
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isCatModalOpen, catSubmitting, isSvcDetailOpen, isDrawerOpen]);

  // Fetch filter categories list
  const loadFilterCategories = useCallback(async () => {
    try {
      const res = await servicesCatalogService.getServiceCategories({ all: true });
      setAllCategories(res.items || []);
    } catch {
      // ignore
    }
  }, []);

  const loadServices = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setSvcRefreshing(true);
      else setSvcLoading(true);
      setSvcError(null);

      try {
        const res = await servicesCatalogService.getServices({
          page: svcPage,
          limit,
          search: debouncedSvcSearch.trim() || undefined,
          category: svcCategoryFilter || undefined,
          status: svcStatusFilter !== 'All' ? svcStatusFilter : undefined,
        });
        setServices(res.items || []);
        setSvcTotal(res.total || 0);
      } catch (err: any) {
        setSvcError(err?.message || 'Failed to load services.');
      } finally {
        setSvcLoading(false);
        setSvcRefreshing(false);
      }
    },
    [svcPage, limit, debouncedSvcSearch, svcCategoryFilter, svcStatusFilter],
  );

  const loadCategories = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setCatRefreshing(true);
      else setCatLoading(true);
      setCatError(null);

      try {
        const res = await servicesCatalogService.getServiceCategories({
          page: catPage,
          limit,
          search: debouncedCatSearch.trim() || undefined,
          status: catStatusFilter !== 'All' ? catStatusFilter : undefined,
        });
        setCategories(res.items || []);
        setCatTotal(res.total || 0);
        if (res.meta) {
          setCatMeta(res.meta);
        } else {
          setCatMeta({
            total: res.total,
            page: catPage,
            limit,
            totalPages: res.totalPages,
            totalCategories: res.total,
            activeCategories: (res.items || []).filter((c) => c.status === 'ACTIVE').length,
            totalLinkedServices: 0,
          });
        }
      } catch (err: any) {
        setCatError(err?.message || 'Failed to load service categories.');
      } finally {
        setCatLoading(false);
        setCatRefreshing(false);
      }
    },
    [catPage, limit, debouncedCatSearch, catStatusFilter],
  );

  useEffect(() => {
    if (isFocused) {
      loadFilterCategories();
      if (activeTab === 'services') {
        loadServices();
      } else {
        loadCategories();
      }
    }
  }, [isFocused, activeTab, loadFilterCategories, loadServices, loadCategories]);

  // ─── Service Actions ─────────────────────────────────────────────────────
  const handleToggleServiceStatus = (svc: ServiceMaster) => {
    if (!svc._id) return;
    const nextStatus: 'Active' | 'Inactive' =
      svc.status === 'Active' ? 'Inactive' : 'Active';
    Alert.alert(
      `${nextStatus === 'Active' ? 'Activate' : 'Deactivate'} Service`,
      `Are you sure you want to mark "${svc.name}" as ${nextStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await servicesCatalogService.updateServiceStatus(svc._id!, nextStatus);
              setBanner({
                text: `Service "${svc.name}" marked as ${nextStatus}.`,
                type: 'success',
              });
              await loadServices();
            } catch (err: any) {
              setBanner({
                text: err?.message || 'Failed to update service status.',
                type: 'error',
              });
            }
          },
        },
      ],
    );
  };

  const handleDeleteService = (svc: ServiceMaster) => {
    if (!svc._id) return;
    Alert.alert(
      'Delete Service',
      `Are you sure you want to permanently delete "${svc.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await servicesCatalogService.deleteService(svc._id!);
              setBanner({
                text: `Service "${svc.name}" deleted.`,
                type: 'success',
              });
              if (selectedService?._id === svc._id) {
                setIsSvcDetailOpen(false);
                setSelectedService(null);
              }
              await loadServices();
            } catch (err: any) {
              setBanner({
                text: err?.message || 'Failed to delete service.',
                type: 'error',
              });
            }
          },
        },
      ],
    );
  };

  // ─── Category Actions ────────────────────────────────────────────────────
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCatName('');
    setCatShortDesc('');
    setCatDesc('');
    setCatSortOrder('0');
    setCatStatus('ACTIVE');
    setCatFormError(null);
    setIsCatModalOpen(true);
  };

  const handleOpenEditCategory = (cat: ServiceCategoryData) => {
    setEditingCategory(cat);
    setCatName(cat.name || '');
    setCatShortDesc(cat.shortDescription || '');
    setCatDesc(cat.description || '');
    setCatSortOrder(String(cat.sortOrder ?? 0));
    setCatStatus(cat.status || 'ACTIVE');
    setCatFormError(null);
    setIsCatModalOpen(true);
  };

  const handleSaveCategory = async () => {
    if (!catName.trim()) {
      setCatFormError('Category Name is required.');
      return;
    }
    const orderNum = parseInt(catSortOrder, 10);
    const payload: CreateServiceCategoryPayload = {
      name: catName.trim(),
      shortDescription: catShortDesc.trim() || undefined,
      description: catDesc.trim() || undefined,
      sortOrder: Number.isNaN(orderNum) || orderNum < 0 ? 0 : orderNum,
      status: catStatus,
    };

    setCatSubmitting(true);
    setCatFormError(null);
    try {
      if (editingCategory) {
        await servicesCatalogService.updateServiceCategory(editingCategory._id, payload);
        setBanner({
          text: `Category "${payload.name}" updated.`,
          type: 'success',
        });
      } else {
        await servicesCatalogService.createServiceCategory(payload);
        setBanner({
          text: `Category "${payload.name}" created.`,
          type: 'success',
        });
      }
      setIsCatModalOpen(false);
      await Promise.all([loadCategories(), loadFilterCategories()]);
    } catch (err: any) {
      setCatFormError(err?.message || 'Failed to save category.');
    } finally {
      setCatSubmitting(false);
    }
  };

  const handleToggleCategoryStatus = (cat: ServiceCategoryData) => {
    const nextStatus: ServiceCategoryStatus =
      cat.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    Alert.alert(
      `${nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate'} Category`,
      `Are you sure you want to mark "${cat.name}" as ${nextStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              await servicesCatalogService.updateServiceCategoryStatus(cat._id, nextStatus);
              setBanner({
                text: `Category "${cat.name}" marked as ${nextStatus}.`,
                type: 'success',
              });
              await Promise.all([loadCategories(), loadFilterCategories()]);
            } catch (err: any) {
              setBanner({
                text: err?.message || 'Failed to update category status.',
                type: 'error',
              });
            }
          },
        },
      ],
    );
  };

  const handleDeleteCategory = (cat: ServiceCategoryData) => {
    if (cat.servicesCount && cat.servicesCount > 0) {
      Alert.alert(
        'Cannot Delete Category',
        `"${cat.name}" has ${cat.servicesCount} linked service(s). Reassign or delete those services first.`,
        [{ text: 'Understood', style: 'default' }],
      );
      return;
    }

    Alert.alert(
      'Delete Category',
      `Are you sure you want to delete "${cat.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await servicesCatalogService.deleteServiceCategory(cat._id);
              setBanner({
                text: `Category "${cat.name}" deleted.`,
                type: 'success',
              });
              await Promise.all([loadCategories(), loadFilterCategories()]);
            } catch (err: any) {
              setBanner({
                text: err?.message || 'Failed to delete category.',
                type: 'error',
              });
            }
          },
        },
      ],
    );
  };

  const svcTotalPages = Math.max(1, Math.ceil(svcTotal / limit));
  const catTotalPages = Math.max(1, Math.ceil(catTotal / limit));

  // ─── Render Service Master Card ──────────────────────────────────────────
  const renderServiceCard = ({ item }: { item: ServiceMaster }) => {
    const isActive = item.status === 'Active';
    const catLabel =
      item.categoryDoc?.name || item.category || item.categoryNameSnapshot || 'Uncategorized';

    return (
      <TouchableOpacity
        style={[styles.card, SHADOWS.sm]}
        activeOpacity={0.82}
        onPress={() => {
          setSelectedService(item);
          setIsSvcDetailOpen(true);
        }}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={styles.catBadgeRow}>
              <View style={styles.catPill}>
                <Text style={styles.catPillText} numberOfLines={1}>
                  {catLabel}
                </Text>
              </View>
              <Text style={styles.billingText}>
                {item.pricingType} • {item.billingCycle}
              </Text>
            </View>
          </View>

          <View style={styles.priceStatusCol}>
            <Text style={styles.priceText}>{formatINR(item.defaultPrice)}</Text>
            <View
              style={[
                styles.statusBadge,
                isActive ? styles.statusActive : styles.statusInactive,
              ]}>
              <Text
                style={[
                  styles.statusText,
                  { color: isActive ? '#047857' : '#B91C1C' },
                ]}>
                {item.status}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.cardDesc} numberOfLines={2}>
          {item.shortDescription || 'No description provided.'}
        </Text>

        <View style={styles.cardDivider} />

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => {
              setSelectedService(item);
              setIsSvcDetailOpen(true);
            }}>
            <AppIcon name="eye" size={15} color="#475569" />
            <Text style={styles.actionText}>View</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('ServiceForm', { serviceId: item._id })}>
            <AppIcon name="edit" size={15} color="#4F46E5" />
            <Text style={[styles.actionText, { color: '#4F46E5' }]}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() =>
              navigation.navigate('ServiceForm', { duplicateFrom: item })
            }>
            <AppIcon name="plus" size={15} color="#0284C7" />
            <Text style={[styles.actionText, { color: '#0284C7' }]}>Copy</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleToggleServiceStatus(item)}>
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
            onPress={() => handleDeleteService(item)}>
            <AppIcon name="trash" size={15} color="#DC2626" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  // ─── Render Category Card ────────────────────────────────────────────────
  const renderCategoryCard = ({ item }: { item: ServiceCategoryData }) => {
    const isActive = item.status === 'ACTIVE';

    return (
      <View style={[styles.card, SHADOWS.sm]}>
        <View style={styles.cardTop}>
          <View style={styles.catTitleWrap}>
            <View style={styles.catIconBox}>
              <AppIcon name="layers" size={18} color="#4F46E5" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.billingText}>
                Order #{item.sortOrder ?? 0} • {item.servicesCount ?? 0} linked service(s)
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBadge,
              isActive ? styles.statusActive : styles.statusInactive,
            ]}>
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
          {item.shortDescription || item.description || 'No description provided.'}
        </Text>

        <View style={styles.cardDivider} />

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleOpenEditCategory(item)}>
            <AppIcon name="edit" size={15} color="#4F46E5" />
            <Text style={[styles.actionText, { color: '#4F46E5' }]}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleToggleCategoryStatus(item)}>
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
              {isActive ? 'Deactivate' : 'Activate'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleDeleteCategory(item)}>
            <AppIcon name="trash" size={15} color="#DC2626" />
            <Text style={[styles.actionText, { color: '#DC2626' }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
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
            Services Catalog
          </Text>
          <Text style={styles.topSubtitle} numberOfLines={1}>
            Master services & category offerings
          </Text>
        </View>

        <TouchableOpacity
          style={styles.createBtn}
          onPress={() => {
            if (activeTab === 'services') {
              navigation.navigate('ServiceForm', {});
            } else {
              handleOpenAddCategory();
            }
          }}>
          <AppIcon name="plus" size={16} color="#FFFFFF" />
          <Text style={styles.createBtnText}>
            {activeTab === 'services' ? 'Service' : 'Category'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Sub-Navigation Tabs (Service Master vs Service Categories) */}
      <View style={styles.subNav}>
        <TouchableOpacity
          style={[
            styles.subNavTab,
            activeTab === 'services' && styles.subNavTabActive,
          ]}
          onPress={() => setActiveTab('services')}>
          <AppIcon
            name="briefcase"
            size={16}
            color={activeTab === 'services' ? '#4F46E5' : '#64748B'}
          />
          <Text
            style={[
              styles.subNavText,
              activeTab === 'services' && styles.subNavTextActive,
            ]}>
            Service Master
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.subNavTab,
            activeTab === 'categories' && styles.subNavTabActive,
          ]}
          onPress={() => setActiveTab('categories')}>
          <AppIcon
            name="layers"
            size={16}
            color={activeTab === 'categories' ? '#4F46E5' : '#64748B'}
          />
          <Text
            style={[
              styles.subNavText,
              activeTab === 'categories' && styles.subNavTextActive,
            ]}>
            Service Categories
          </Text>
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

      {/* ─── TAB 1: SERVICE MASTER ─────────────────────────────────────────── */}
      {activeTab === 'services' ? (
        <FlatList
          data={svcLoading || svcError ? [] : services}
          keyExtractor={(item, idx) => item._id || String(idx)}
          renderItem={renderServiceCard}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 12 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={svcRefreshing}
              onRefresh={() => loadServices(true)}
              colors={['#4F46E5']}
              tintColor="#4F46E5"
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {/* Search */}
              <View style={styles.searchBox}>
                <AppIcon name="search" size={16} color="#94A3B8" />
                <TextInput
                  value={svcSearch}
                  onChangeText={setSvcSearch}
                  placeholder="Search services..."
                  placeholderTextColor="#94A3B8"
                  style={styles.searchInput}
                />
                {svcSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setSvcSearch('')}>
                    <AppIcon name="close" size={14} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Category Filter Chips */}
              {allCategories.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterChipsRow}>
                  <TouchableOpacity
                    style={[
                      styles.filterChip,
                      !svcCategoryFilter && styles.filterChipActive,
                    ]}
                    onPress={() => {
                      setSvcCategoryFilter('');
                      setSvcPage(1);
                    }}>
                    <Text
                      style={[
                        styles.filterChipText,
                        !svcCategoryFilter && styles.filterChipTextActive,
                      ]}>
                      All Categories
                    </Text>
                  </TouchableOpacity>
                  {allCategories.map((cat) => {
                    const active = svcCategoryFilter === cat.name;
                    return (
                      <TouchableOpacity
                        key={cat._id}
                        style={[
                          styles.filterChip,
                          active && styles.filterChipActive,
                        ]}
                        onPress={() => {
                          setSvcCategoryFilter(cat.name);
                          setSvcPage(1);
                        }}>
                        <Text
                          style={[
                            styles.filterChipText,
                            active && styles.filterChipTextActive,
                          ]}>
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              {/* Status Tabs */}
              <View style={styles.tabsRow}>
                {SERVICE_STATUS_TABS.map((tab) => {
                  const active = svcStatusFilter === tab;
                  return (
                    <TouchableOpacity
                      key={tab}
                      style={[styles.tabPill, active && styles.tabPillActive]}
                      onPress={() => {
                        setSvcStatusFilter(tab);
                        setSvcPage(1);
                      }}>
                      <Text
                        style={[
                          styles.tabText,
                          active && styles.tabTextActive,
                        ]}>
                        {tab}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          }
          ListEmptyComponent={
            svcLoading ? (
              <View style={styles.centerState}>
                <ActivityIndicator size="large" color="#4F46E5" />
                <Text style={styles.stateTitle}>Loading services...</Text>
              </View>
            ) : svcError ? (
              <View style={styles.centerState}>
                <AppIcon name="alert" size={28} color="#EF4444" />
                <Text style={styles.stateTitle}>{svcError}</Text>
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => loadServices()}>
                  <Text style={styles.retryBtnText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.centerState}>
                <AppIcon name="briefcase" size={30} color="#94A3B8" />
                <Text style={styles.stateTitle}>No services found</Text>
                <Text style={styles.stateSub}>
                  Create a reusable service for quotations and agreements.
                </Text>
                <TouchableOpacity
                  style={styles.emptyCreateBtn}
                  onPress={() => navigation.navigate('ServiceForm', {})}>
                  <AppIcon name="plus" size={16} color="#FFFFFF" />
                  <Text style={styles.emptyCreateBtnText}>Create Service</Text>
                </TouchableOpacity>
              </View>
            )
          }
          ListFooterComponent={
            !svcLoading && !svcError && svcTotal > limit ? (
              <View style={styles.paginationBar}>
                <TouchableOpacity
                  style={[styles.pageBtn, svcPage <= 1 && styles.pageBtnDisabled]}
                  disabled={svcPage <= 1}
                  onPress={() => setSvcPage((p) => Math.max(1, p - 1))}>
                  <Text style={styles.pageBtnText}>Previous</Text>
                </TouchableOpacity>
                <Text style={styles.pageInfo}>
                  Page {svcPage} of {svcTotalPages}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.pageBtn,
                    svcPage >= svcTotalPages && styles.pageBtnDisabled,
                  ]}
                  disabled={svcPage >= svcTotalPages}
                  onPress={() =>
                    setSvcPage((p) => Math.min(svcTotalPages, p + 1))
                  }>
                  <Text style={styles.pageBtnText}>Next</Text>
                </TouchableOpacity>
              </View>
            ) : undefined
          }
        />
      ) : (
        /* ─── TAB 2: SERVICE CATEGORIES ───────────────────────────────────── */
        <FlatList
          data={catLoading || catError ? [] : categories}
          keyExtractor={(item) => item._id}
          renderItem={renderCategoryCard}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 12 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={catRefreshing}
              onRefresh={() => loadCategories(true)}
              colors={['#4F46E5']}
              tintColor="#4F46E5"
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {/* 3 Metrics Cards */}
              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Text style={styles.statLabel}>CATEGORIES</Text>
                  <Text style={styles.statValue}>
                    {catMeta.totalCategories ?? catTotal}
                  </Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={[styles.statLabel, { color: '#059669' }]}>
                    ACTIVE
                  </Text>
                  <Text style={[styles.statValue, { color: '#059669' }]}>
                    {catMeta.activeCategories ?? 0}
                  </Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={[styles.statLabel, { color: '#4F46E5' }]}>
                    LINKED
                  </Text>
                  <Text style={[styles.statValue, { color: '#4F46E5' }]}>
                    {catMeta.totalLinkedServices ?? 0}
                  </Text>
                </View>
              </View>

              {/* Search */}
              <View style={styles.searchBox}>
                <AppIcon name="search" size={16} color="#94A3B8" />
                <TextInput
                  value={catSearch}
                  onChangeText={setCatSearch}
                  placeholder="Search categories..."
                  placeholderTextColor="#94A3B8"
                  style={styles.searchInput}
                />
                {catSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setCatSearch('')}>
                    <AppIcon name="close" size={14} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Status Tabs */}
              <View style={styles.tabsRow}>
                {CATEGORY_STATUS_TABS.map((tab) => {
                  const active = catStatusFilter === tab;
                  return (
                    <TouchableOpacity
                      key={tab}
                      style={[styles.tabPill, active && styles.tabPillActive]}
                      onPress={() => {
                        setCatStatusFilter(tab);
                        setCatPage(1);
                      }}>
                      <Text
                        style={[
                          styles.tabText,
                          active && styles.tabTextActive,
                        ]}>
                        {tab === 'All'
                          ? 'All'
                          : tab === 'ACTIVE'
                            ? 'Active'
                            : 'Inactive'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          }
          ListEmptyComponent={
            catLoading ? (
              <View style={styles.centerState}>
                <ActivityIndicator size="large" color="#4F46E5" />
                <Text style={styles.stateTitle}>Loading categories...</Text>
              </View>
            ) : catError ? (
              <View style={styles.centerState}>
                <AppIcon name="alert" size={28} color="#EF4444" />
                <Text style={styles.stateTitle}>{catError}</Text>
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => loadCategories()}>
                  <Text style={styles.retryBtnText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.centerState}>
                <AppIcon name="layers" size={30} color="#94A3B8" />
                <Text style={styles.stateTitle}>No categories found</Text>
                <TouchableOpacity
                  style={styles.emptyCreateBtn}
                  onPress={handleOpenAddCategory}>
                  <AppIcon name="plus" size={16} color="#FFFFFF" />
                  <Text style={styles.emptyCreateBtnText}>Add Category</Text>
                </TouchableOpacity>
              </View>
            )
          }
          ListFooterComponent={
            !catLoading && !catError && catTotal > limit ? (
              <View style={styles.paginationBar}>
                <TouchableOpacity
                  style={[styles.pageBtn, catPage <= 1 && styles.pageBtnDisabled]}
                  disabled={catPage <= 1}
                  onPress={() => setCatPage((p) => Math.max(1, p - 1))}>
                  <Text style={styles.pageBtnText}>Previous</Text>
                </TouchableOpacity>
                <Text style={styles.pageInfo}>
                  Page {catPage} of {catTotalPages}
                </Text>
                <TouchableOpacity
                  style={[
                    styles.pageBtn,
                    catPage >= catTotalPages && styles.pageBtnDisabled,
                  ]}
                  disabled={catPage >= catTotalPages}
                  onPress={() =>
                    setCatPage((p) => Math.min(catTotalPages, p + 1))
                  }>
                  <Text style={styles.pageBtnText}>Next</Text>
                </TouchableOpacity>
              </View>
            ) : undefined
          }
        />
      )}

      {/* ─── Service Details Bottom Sheet ────────────────────────────────── */}
      <Modal
        visible={isSvcDetailOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsSvcDetailOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={() => setIsSvcDetailOpen(false)}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>

          <View
            style={[
              styles.sheetContainer,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle} numberOfLines={1}>
                  {selectedService?.name || 'Service Details'}
                </Text>
                <Text style={styles.sheetSub}>
                  {selectedService?.categoryDoc?.name ||
                    selectedService?.category ||
                    'Service Master'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsSvcDetailOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody} showsVerticalScrollIndicator={false}>
              <View style={styles.detailCard}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Default Price</Text>
                  <Text style={styles.detailPrice}>
                    {formatINR(selectedService?.defaultPrice)}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Pricing & Cycle</Text>
                  <Text style={styles.detailVal}>
                    {selectedService?.pricingType} • {selectedService?.billingCycle}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Tax (GST)</Text>
                  <Text style={styles.detailVal}>
                    {selectedService?.taxApplicable
                      ? `${selectedService?.taxRate ?? 18}%`
                      : 'Not Applicable'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Quantity Range</Text>
                  <Text style={styles.detailVal}>
                    Min {selectedService?.minimumQuantity ?? 1}
                    {selectedService?.maximumQuantity
                      ? ` – Max ${selectedService.maximumQuantity}`
                      : '+'}
                  </Text>
                </View>
              </View>

              {selectedService?.shortDescription ? (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSecTitle}>Description</Text>
                  <Text style={styles.detailSecText}>
                    {selectedService.shortDescription}
                  </Text>
                  {selectedService.detailedDescription ? (
                    <Text style={[styles.detailSecText, { marginTop: 6 }]}>
                      {selectedService.detailedDescription}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              {selectedService?.deliverables &&
              selectedService.deliverables.length > 0 ? (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSecTitle}>
                    Deliverables ({selectedService.deliverables.length})
                  </Text>
                  {selectedService.deliverables.map((d, i) => (
                    <View key={i} style={styles.delivRow}>
                      <AppIcon name="check" size={14} color="#10B981" />
                      <Text style={styles.delivText}>
                        {d.name} ({d.quantity ?? 1} {d.unit || 'Unit'})
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {selectedService?.tags && selectedService.tags.length > 0 ? (
                <View style={styles.detailSection}>
                  <Text style={styles.detailSecTitle}>Tags</Text>
                  <View style={styles.tagsWrap}>
                    {selectedService.tags.map((tag, i) => (
                      <View key={i} style={styles.tagPill}>
                        <Text style={styles.tagText}>#{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </ScrollView>

            {selectedService?._id && (
              <View style={styles.sheetFooter}>
                <TouchableOpacity
                  style={styles.sheetEditBtn}
                  onPress={() => {
                    const id = selectedService._id;
                    setIsSvcDetailOpen(false);
                    navigation.navigate('ServiceForm', { serviceId: id });
                  }}>
                  <AppIcon name="edit" size={16} color="#FFFFFF" />
                  <Text style={styles.sheetEditText}>Edit Service</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ─── Category Create / Edit Modal ────────────────────────────────── */}
      <Modal
        visible={isCatModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!catSubmitting) setIsCatModalOpen(false);
        }}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback
            onPress={() => {
              if (!catSubmitting) setIsCatModalOpen(false);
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
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>
                  {editingCategory ? 'Edit Category' : 'Add Service Category'}
                </Text>
                <Text style={styles.sheetSub}>
                  Organize service offerings into clean catalog groups
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                disabled={catSubmitting}
                onPress={() => setIsCatModalOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.sheetBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {catFormError && (
                <View style={styles.formErrorBox}>
                  <AppIcon name="alert" size={16} color="#DC2626" />
                  <Text style={styles.formErrorText}>{catFormError}</Text>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  CATEGORY NAME <Text style={styles.req}>*</Text>
                </Text>
                <TextInput
                  value={catName}
                  onChangeText={setCatName}
                  placeholder="e.g. Digital Marketing"
                  placeholderTextColor="#94A3B8"
                  style={styles.textInput}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>SHORT DESCRIPTION</Text>
                <TextInput
                  value={catShortDesc}
                  onChangeText={setCatShortDesc}
                  placeholder="Brief one-line summary..."
                  placeholderTextColor="#94A3B8"
                  style={styles.textInput}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>DESCRIPTION</Text>
                <TextInput
                  value={catDesc}
                  onChangeText={setCatDesc}
                  placeholder="Detailed category notes..."
                  placeholderTextColor="#94A3B8"
                  style={[styles.textInput, styles.textArea]}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.twoCol}>
                <View style={styles.halfCol}>
                  <Text style={styles.fieldLabel}>SORT ORDER</Text>
                  <TextInput
                    value={catSortOrder}
                    onChangeText={(txt) => setCatSortOrder(txt.replace(/[^0-9]/g, ''))}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor="#94A3B8"
                    style={styles.textInput}
                  />
                </View>
                <View style={styles.halfCol}>
                  <Text style={styles.fieldLabel}>STATUS</Text>
                  <View style={styles.statusSwitchRow}>
                    <TouchableOpacity
                      style={[
                        styles.statusOption,
                        catStatus === 'ACTIVE' && styles.statusOptionActive,
                      ]}
                      onPress={() => setCatStatus('ACTIVE')}>
                      <Text
                        style={[
                          styles.statusOptionText,
                          catStatus === 'ACTIVE' && styles.statusOptionTextActive,
                        ]}>
                        Active
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.statusOption,
                        catStatus === 'INACTIVE' && styles.statusOptionInactive,
                      ]}
                      onPress={() => setCatStatus('INACTIVE')}>
                      <Text
                        style={[
                          styles.statusOptionText,
                          catStatus === 'INACTIVE' && styles.statusOptionTextInactive,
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
                disabled={catSubmitting}
                onPress={() => setIsCatModalOpen(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, catSubmitting && { opacity: 0.65 }]}
                disabled={catSubmitting}
                onPress={handleSaveCategory}>
                {catSubmitting && <ActivityIndicator size="small" color="#FFFFFF" />}
                <Text style={styles.submitBtnText}>
                  {editingCategory ? 'Save Changes' : 'Add Category'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Drawer */}
      <SuperAdminDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="ServicesCatalog"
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
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: 12,
    gap: 6,
  },
  createBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  subNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingHorizontal: 16,
    gap: 20,
  },
  subNavTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  subNavTabActive: { borderBottomColor: '#4F46E5' },
  subNavText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  subNavTextActive: { color: '#4F46E5', fontWeight: '700' },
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
  listContent: { paddingHorizontal: 16, paddingTop: 14 },
  listHeader: { marginBottom: 12, gap: 10 },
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
  searchBox: {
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
  filterChipsRow: { gap: 8, paddingVertical: 2 },
  filterChip: {
    paddingHorizontal: 14,
    minHeight: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5' },
  filterChipText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  filterChipTextActive: { color: '#4F46E5', fontWeight: '700' },
  tabsRow: { flexDirection: 'row', gap: 8 },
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
  tabPillActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  tabTextActive: { color: '#FFFFFF' },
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  catBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' },
  catPill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  catPillText: { fontSize: 11, fontWeight: '700', color: '#4F46E5' },
  billingText: { fontSize: 11, color: '#64748B', marginTop: 2 },
  priceStatusCol: { alignItems: 'flex-end', gap: 4 },
  priceText: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 16,
    borderWidth: 1,
  },
  statusActive: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  statusInactive: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  statusText: { fontSize: 11, fontWeight: '700' },
  cardDesc: { fontSize: 13, color: '#475569', marginTop: 10, lineHeight: 19 },
  catTitleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  catIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardDivider: { height: 1, backgroundColor: '#F1F5F9', marginTop: 12, marginBottom: 6 },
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
  actionText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  centerState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 10,
    textAlign: 'center',
  },
  stateSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 14,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 20,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryBtnText: { color: '#4F46E5', fontSize: 13, fontWeight: '700' },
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
  emptyCreateBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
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
  pageBtnDisabled: { opacity: 0.45 },
  pageBtnText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  pageInfo: { fontSize: 13, fontWeight: '600', color: '#64748B' },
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
    gap: 12,
  },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  sheetSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  sheetBody: { paddingHorizontal: 20, paddingTop: 14 },
  detailCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
  },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  detailPrice: { fontSize: 17, fontWeight: '800', color: '#4F46E5' },
  detailVal: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  detailSection: { marginTop: 16 },
  detailSecTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A', marginBottom: 6 },
  detailSecText: { fontSize: 13, color: '#475569', lineHeight: 19 },
  delivRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  delivText: { fontSize: 13, color: '#334155', flex: 1 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tagPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  tagText: { fontSize: 12, color: '#475569', fontWeight: '600' },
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
    gap: 8,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
  },
  sheetEditText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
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
  fieldGroup: { marginBottom: 14 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  req: { color: '#EF4444' },
  textInput: {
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
  twoCol: { flexDirection: 'row', gap: 12, marginBottom: 18 },
  halfCol: { flex: 1 },
  statusSwitchRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 3,
    minHeight: 46,
  },
  statusOption: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  statusOptionActive: { backgroundColor: '#FFFFFF' },
  statusOptionInactive: { backgroundColor: '#FFFFFF' },
  statusOptionText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  statusOptionTextActive: { color: '#059669', fontWeight: '700' },
  statusOptionTextInactive: { color: '#DC2626', fontWeight: '700' },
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
