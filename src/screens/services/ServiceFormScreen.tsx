import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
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
  Deliverable,
  ServiceCategoryData,
  ServiceMaster,
  servicesCatalogService,
} from '../../api/servicesCatalog.service';
import { AppIcon } from '../../components/AppIcon';

const PRICING_TYPES: ServiceMaster['pricingType'][] = [
  'Fixed Price',
  'Per Hour',
  'Per Unit',
  'Custom',
];

const BILLING_CYCLES: ServiceMaster['billingCycle'][] = [
  'One Time',
  'Monthly',
  'Quarterly',
  'Half Yearly',
  'Yearly',
];

export default function ServiceFormScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ServiceForm'>>();

  const serviceId = route.params?.serviceId;
  const duplicateFrom = route.params?.duplicateFrom as ServiceMaster | undefined;
  const isEditing = Boolean(serviceId);

  const [loading, setLoading] = useState(Boolean(serviceId));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [categories, setCategories] = useState<ServiceCategoryData[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // Form fields
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [defaultPrice, setDefaultPrice] = useState('0');
  const [pricingType, setPricingType] = useState<ServiceMaster['pricingType']>('Fixed Price');
  const [billingCycle, setBillingCycle] = useState<ServiceMaster['billingCycle']>('Monthly');
  const [minimumQuantity, setMinimumQuantity] = useState('1');
  const [maximumQuantity, setMaximumQuantity] = useState('');
  const [taxApplicable, setTaxApplicable] = useState(true);
  const [taxRate, setTaxRate] = useState('18');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [tagsText, setTagsText] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (submitting) return true;
      navigation.goBack();
      return true;
    });
    return () => sub.remove();
  }, [navigation, submitting]);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      setCategoriesLoading(true);
      let loadedCategories: ServiceCategoryData[] = [];
      try {
        const res = await servicesCatalogService.getServiceCategories(
          isEditing ? { all: true } : { status: 'ACTIVE', all: true },
        );
        loadedCategories = res.items || [];
        if (mounted) setCategories(loadedCategories);
      } catch {
        // Non-fatal: categories list may still be empty
      } finally {
        if (mounted) setCategoriesLoading(false);
      }

      if (serviceId) {
        setLoading(true);
        try {
          const data = await servicesCatalogService.getServiceById(serviceId);
          if (!mounted) return;
          populateFromService(data, loadedCategories);
        } catch (err: any) {
          if (mounted) setError(err?.message || 'Failed to load service details.');
        } finally {
          if (mounted) setLoading(false);
        }
      } else if (duplicateFrom) {
        populateFromService(
          {
            ...duplicateFrom,
            name: `${duplicateFrom.name} (Copy)`,
          },
          loadedCategories,
        );
      }
    };

    init();
    return () => {
      mounted = false;
    };
  }, [serviceId, duplicateFrom, isEditing]);

  const populateFromService = (
    data: ServiceMaster,
    loadedCats: ServiceCategoryData[],
  ) => {
    setName(data.name || '');

    const rawCatId =
      typeof data.categoryId === 'object' && (data.categoryId as any)?._id
        ? (data.categoryId as any)._id
        : typeof data.categoryId === 'string'
          ? data.categoryId
          : '';
    const rawCatName =
      data.categoryDoc?.name || data.category || data.categoryNameSnapshot || '';

    const matched =
      loadedCats.find((c) => c._id === rawCatId) ||
      loadedCats.find((c) => c.name.toLowerCase() === rawCatName.toLowerCase());

    setCategoryId(matched?._id || rawCatId || '');
    setCategoryName(matched?.name || rawCatName || '');
    setShortDescription(data.shortDescription || '');
    setDetailedDescription(data.detailedDescription || '');
    setDefaultPrice(String(data.defaultPrice ?? 0));
    setPricingType(data.pricingType || 'Fixed Price');
    setBillingCycle(data.billingCycle || 'Monthly');
    setMinimumQuantity(data.minimumQuantity !== undefined ? String(data.minimumQuantity) : '1');
    setMaximumQuantity(data.maximumQuantity !== undefined ? String(data.maximumQuantity) : '');
    setTaxApplicable(data.taxApplicable !== undefined ? Boolean(data.taxApplicable) : true);
    setTaxRate(data.taxRate !== undefined ? String(data.taxRate) : '18');
    setStatus(data.status || 'Active');
    setDeliverables(Array.isArray(data.deliverables) ? data.deliverables : []);
    setTagsText(Array.isArray(data.tags) ? data.tags.join(', ') : '');
    setInternalNotes(data.internalNotes || '');
  };

  const handleSelectCategory = (cat: ServiceCategoryData) => {
    setCategoryId(cat._id);
    setCategoryName(cat.name);
  };

  const handleAddDeliverable = () => {
    setDeliverables((prev) => [
      ...prev,
      { name: '', quantity: 1, unit: 'Unit', included: true },
    ]);
  };

  const handleUpdateDeliverable = (
    index: number,
    patch: Partial<Deliverable>,
  ) => {
    setDeliverables((prev) =>
      prev.map((d, i) => (i === index ? { ...d, ...patch } : d)),
    );
  };

  const handleRemoveDeliverable = (index: number) => {
    setDeliverables((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Service Name is required.');
      return;
    }
    if (!shortDescription.trim()) {
      setError('Short Description is required.');
      return;
    }
    if (!categoryId && !categoryName) {
      setError('Please select a Service Category.');
      return;
    }

    const parsedPrice = Number(defaultPrice);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('Default Price must be a valid non-negative number.');
      return;
    }

    const parsedMinQty = minimumQuantity ? parseInt(minimumQuantity, 10) : undefined;
    const parsedMaxQty = maximumQuantity ? parseInt(maximumQuantity, 10) : undefined;
    const parsedTaxRate = taxApplicable && taxRate ? Number(taxRate) : 0;

    const cleanedDeliverables = deliverables
      .filter((d) => d.name.trim().length > 0)
      .map((d) => ({
        name: d.name.trim(),
        description: d.description?.trim() || undefined,
        quantity: Number(d.quantity) || 1,
        unit: d.unit?.trim() || 'Unit',
        included: d.included !== false,
      }));

    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: Partial<ServiceMaster> = {
      name: name.trim(),
      categoryId: categoryId || undefined,
      category: categoryName || undefined,
      shortDescription: shortDescription.trim(),
      detailedDescription: detailedDescription.trim() || undefined,
      defaultPrice: parsedPrice,
      pricingType,
      billingCycle,
      minimumQuantity: parsedMinQty,
      maximumQuantity: parsedMaxQty,
      taxApplicable,
      taxRate: parsedTaxRate,
      status,
      deliverables: cleanedDeliverables,
      tags: parsedTags,
      internalNotes: internalNotes.trim() || undefined,
    };

    setSubmitting(true);
    setError(null);

    try {
      if (isEditing && serviceId) {
        await servicesCatalogService.updateService(serviceId, payload);
      } else {
        await servicesCatalogService.createService(payload);
      }
      navigation.goBack();
    } catch (err: any) {
      setError(err?.message || 'Failed to save service. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          disabled={submitting}
          onPress={() => navigation.goBack()}>
          <AppIcon name="back" size={20} color="#0F172A" />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>
            {isEditing
              ? 'Edit Service'
              : duplicateFrom
                ? 'Duplicate Service'
                : 'Create Service'}
          </Text>
          <Text style={styles.headerSub}>
            Configure pricing, billing cycle & deliverables
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerLoader}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loaderText}>Loading service...</Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {error && (
              <View style={styles.errorBanner}>
                <AppIcon name="alert" size={16} color="#DC2626" />
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            )}

            {/* Basic Information */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Basic Information</Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  SERVICE NAME <Text style={styles.req}>*</Text>
                </Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Monthly SEO & Content Retainer"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  CATEGORY <Text style={styles.req}>*</Text>
                </Text>
                {categoriesLoading ? (
                  <ActivityIndicator size="small" color="#4F46E5" />
                ) : categories.length === 0 ? (
                  <Text style={styles.helperText}>
                    No active categories found. Create a category first.
                  </Text>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipRow}>
                    {categories.map((cat) => {
                      const selected =
                        categoryId === cat._id ||
                        (!categoryId &&
                          categoryName.toLowerCase() === cat.name.toLowerCase());
                      return (
                        <TouchableOpacity
                          key={cat._id}
                          style={[styles.chip, selected && styles.chipSelected]}
                          onPress={() => handleSelectCategory(cat)}>
                          <Text
                            style={[
                              styles.chipText,
                              selected && styles.chipTextSelected,
                            ]}>
                            {cat.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  SHORT DESCRIPTION <Text style={styles.req}>*</Text>
                </Text>
                <TextInput
                  value={shortDescription}
                  onChangeText={setShortDescription}
                  placeholder="Concise summary shown on quotations..."
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>DETAILED DESCRIPTION</Text>
                <TextInput
                  value={detailedDescription}
                  onChangeText={setDetailedDescription}
                  placeholder="Full scope, methodology, and exclusions..."
                  placeholderTextColor="#94A3B8"
                  style={[styles.input, styles.textArea]}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>
            </View>

            {/* Pricing & Billing */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Pricing & Billing</Text>

              <View style={styles.twoCol}>
                <View style={styles.halfCol}>
                  <Text style={styles.label}>DEFAULT PRICE (₹)</Text>
                  <TextInput
                    value={defaultPrice}
                    onChangeText={(txt) => setDefaultPrice(txt.replace(/[^0-9.]/g, ''))}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>

                <View style={styles.halfCol}>
                  <Text style={styles.label}>STATUS</Text>
                  <View style={styles.statusToggle}>
                    <TouchableOpacity
                      style={[
                        styles.statusOpt,
                        status === 'Active' && styles.statusOptActive,
                      ]}
                      onPress={() => setStatus('Active')}>
                      <Text
                        style={[
                          styles.statusOptText,
                          status === 'Active' && styles.statusOptTextActive,
                        ]}>
                        Active
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.statusOpt,
                        status === 'Inactive' && styles.statusOptInactive,
                      ]}
                      onPress={() => setStatus('Inactive')}>
                      <Text
                        style={[
                          styles.statusOptText,
                          status === 'Inactive' && styles.statusOptTextInactive,
                        ]}>
                        Inactive
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>PRICING TYPE</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}>
                  {PRICING_TYPES.map((pt) => {
                    const active = pricingType === pt;
                    return (
                      <TouchableOpacity
                        key={pt}
                        style={[styles.chip, active && styles.chipSelected]}
                        onPress={() => setPricingType(pt)}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextSelected,
                          ]}>
                          {pt}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>BILLING CYCLE</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}>
                  {BILLING_CYCLES.map((bc) => {
                    const active = billingCycle === bc;
                    return (
                      <TouchableOpacity
                        key={bc}
                        style={[styles.chip, active && styles.chipSelected]}
                        onPress={() => setBillingCycle(bc)}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextSelected,
                          ]}>
                          {bc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.twoCol}>
                <View style={styles.halfCol}>
                  <Text style={styles.label}>MIN QUANTITY</Text>
                  <TextInput
                    value={minimumQuantity}
                    onChangeText={(txt) => setMinimumQuantity(txt.replace(/[^0-9]/g, ''))}
                    keyboardType="number-pad"
                    placeholder="1"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
                <View style={styles.halfCol}>
                  <Text style={styles.label}>MAX QUANTITY</Text>
                  <TextInput
                    value={maximumQuantity}
                    onChangeText={(txt) => setMaximumQuantity(txt.replace(/[^0-9]/g, ''))}
                    keyboardType="number-pad"
                    placeholder="Unlimited"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>Tax Applicable (GST)</Text>
                  <Text style={styles.switchSub}>
                    Include tax rate calculation on quotations
                  </Text>
                </View>
                <Switch
                  value={taxApplicable}
                  onValueChange={setTaxApplicable}
                  trackColor={{ false: '#CBD5E1', true: '#A5B4FC' }}
                  thumbColor={taxApplicable ? '#4F46E5' : '#F8FAFC'}
                />
              </View>

              {taxApplicable && (
                <View style={[styles.fieldGroup, { marginTop: 12 }]}>
                  <Text style={styles.label}>TAX RATE (%)</Text>
                  <TextInput
                    value={taxRate}
                    onChangeText={(txt) => setTaxRate(txt.replace(/[^0-9.]/g, ''))}
                    keyboardType="decimal-pad"
                    placeholder="18"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
              )}
            </View>

            {/* Deliverables */}
            <View style={styles.sectionCard}>
              <View style={styles.deliverablesHeader}>
                <Text style={styles.sectionTitle}>Deliverables</Text>
                <TouchableOpacity
                  style={styles.addDelivBtn}
                  onPress={handleAddDeliverable}>
                  <AppIcon name="plus" size={14} color="#4F46E5" />
                  <Text style={styles.addDelivText}>Add Item</Text>
                </TouchableOpacity>
              </View>

              {deliverables.length === 0 ? (
                <Text style={styles.helperText}>
                  No deliverables added yet. Tap "Add Item" to specify deliverables.
                </Text>
              ) : (
                deliverables.map((deliv, idx) => (
                  <View key={idx} style={styles.delivCard}>
                    <View style={styles.delivTopRow}>
                      <Text style={styles.delivIndex}>Item #{idx + 1}</Text>
                      <TouchableOpacity
                        style={styles.delivRemoveBtn}
                        onPress={() => handleRemoveDeliverable(idx)}>
                        <AppIcon name="trash" size={15} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                    <TextInput
                      value={deliv.name}
                      onChangeText={(val) => handleUpdateDeliverable(idx, { name: val })}
                      placeholder="Deliverable name (e.g. Monthly Audit Report)"
                      placeholderTextColor="#94A3B8"
                      style={[styles.input, { marginBottom: 8 }]}
                    />
                    <View style={styles.twoCol}>
                      <View style={styles.halfCol}>
                        <TextInput
                          value={deliv.quantity !== undefined ? String(deliv.quantity) : '1'}
                          onChangeText={(val) =>
                            handleUpdateDeliverable(idx, {
                              quantity: parseInt(val.replace(/[^0-9]/g, ''), 10) || 1,
                            })
                          }
                          keyboardType="number-pad"
                          placeholder="Qty"
                          placeholderTextColor="#94A3B8"
                          style={styles.input}
                        />
                      </View>
                      <View style={styles.halfCol}>
                        <TextInput
                          value={deliv.unit || ''}
                          onChangeText={(val) => handleUpdateDeliverable(idx, { unit: val })}
                          placeholder="Unit (e.g. Posts, Hrs)"
                          placeholderTextColor="#94A3B8"
                          style={styles.input}
                        />
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>

            {/* Tags & Notes */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Metadata & Internal Notes</Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>TAGS (COMMA SEPARATED)</Text>
                <TextInput
                  value={tagsText}
                  onChangeText={setTagsText}
                  placeholder="seo, marketing, retainer"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>INTERNAL NOTES</Text>
                <TextInput
                  value={internalNotes}
                  onChangeText={setInternalNotes}
                  placeholder="Private agency notes (not visible to clients)..."
                  placeholderTextColor="#94A3B8"
                  style={[styles.input, styles.textArea]}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>
          </ScrollView>

          {/* Sticky Footer */}
          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom, 14) },
            ]}>
            <TouchableOpacity
              style={styles.cancelBtn}
              disabled={submitting}
              onPress={() => navigation.goBack()}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, submitting && { opacity: 0.65 }]}
              disabled={submitting}
              onPress={handleSave}>
              {submitting && <ActivityIndicator size="small" color="#FFFFFF" />}
              <Text style={styles.saveBtnText}>
                {isEditing ? 'Update Service' : 'Save Service'}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}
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
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  centerLoader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loaderText: {
    fontSize: 14,
    color: '#64748B',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#B91C1C',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  req: {
    color: '#EF4444',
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
  textArea: {
    minHeight: 88,
  },
  helperText: {
    fontSize: 12,
    color: '#64748B',
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  halfCol: {
    flex: 1,
  },
  statusToggle: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 3,
    minHeight: 46,
  },
  statusOpt: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  statusOptActive: {
    backgroundColor: '#FFFFFF',
  },
  statusOptInactive: {
    backgroundColor: '#FFFFFF',
  },
  statusOptText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  statusOptTextActive: {
    color: '#059669',
    fontWeight: '700',
  },
  statusOptTextInactive: {
    color: '#DC2626',
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 4,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  switchSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  deliverablesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  addDelivBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: 10,
  },
  addDelivText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  delivCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  delivTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  delivIndex: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  delivRemoveBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  cancelBtn: {
    paddingHorizontal: 20,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
