import React, { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useAgencyManagement } from '../../hooks/useAgencyManagement';
import { ScreenHeader } from '../../components/ScreenHeader';
import { AppIcon } from '../../components/AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY } from '../../constants/theme';
import type { CreateAgencyDto, UpdateAgencyDto } from '../../types/agency.types';

type FormData = {
  firstName: string;  // Agency / Company Name
  lastName: string;   // Owner / Contact Person
  email: string;
  phone: string;
  password: string;
  status: string;
};

type FormErrors = Partial<Record<keyof FormData, string>>;

const STATUS_OPTIONS = [
  { label: 'Active (Unrestricted Access)', value: 'ACTIVE' },
  { label: 'Inactive (Suspended)', value: 'INACTIVE' },
];

export default function AgencyFormScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'AgencyForm'>>();

  // id present → edit mode; absent → create mode
  const id = route.params?.id;
  const isEditMode = Boolean(id);

  const { getAgencyById, createAgency, updateAgency, submitting } =
    useAgencyManagement();

  const [loadingAgency, setLoadingAgency] = useState<boolean>(isEditMode);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    status: 'ACTIVE',
  });
  const [errors, setErrors] = useState<FormErrors>({});

  // ─── Prefill form in edit mode ──────────────────────────────────────────────
  useEffect(() => {
    if (isEditMode && id) {
      (async () => {
        setLoadingAgency(true);
        const agency = await getAgencyById(id);
        if (agency) {
          setFormData({
            firstName: agency.firstName || '',
            lastName: agency.lastName || '',
            email: agency.email || '',
            phone: agency.phone || '',
            password: '',
            status: agency.status || 'ACTIVE',
          });
        } else {
          navigation.goBack();
        }
        setLoadingAgency(false);
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEditMode]);

  // ─── Field update helper ────────────────────────────────────────────────────
  const setField = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear individual field error on change
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  // ─── Validation ─────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const errs: FormErrors = {};

    if (!formData.firstName.trim()) {
      errs.firstName = 'Agency / Company name is required.';
    }
    if (!formData.lastName.trim()) {
      errs.lastName = 'Owner / Contact person name is required.';
    }
    if (!formData.email.trim()) {
      errs.email = 'Official email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = 'Please provide a valid email address.';
    }
    if (!isEditMode && !formData.password.trim()) {
      errs.password = 'Initial password is required (minimum 8 characters).';
    } else if (formData.password && formData.password.length < 8) {
      errs.password = 'Password must be at least 8 characters long.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ─── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!validate()) return;

    if (isEditMode && id) {
      const payload: UpdateAgencyDto = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phone: formData.phone.trim() || undefined,
        status: formData.status,
      };
      if (formData.password.trim()) {
        payload.password = formData.password.trim();
      }
      const success = await updateAgency(id, payload);
      if (success) {
        navigation.goBack();
      }
    } else {
      const payload: CreateAgencyDto = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        password: formData.password.trim(),
        status: formData.status,
      };
      const success = await createAgency(payload);
      if (success) {
        navigation.goBack();
      }
    }
  };

  // ─── Loading state (edit prefill) ───────────────────────────────────────────
  if (loadingAgency) {
    return (
      <View style={styles.root}>
        <ScreenHeader
          title={isEditMode ? 'Edit Agency' : 'Provision Agency'}
          subtitle="Super Admin Console"
          onBack={() => navigation.goBack()}
        />
        <View style={styles.centeredLoader}>
          <ActivityIndicator size="large" color={COLORS.textDark} />
          <Text style={styles.loadingText}>Loading agency profile...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScreenHeader
        title={isEditMode ? 'Edit Agency' : 'Provision Agency'}
        subtitle={
          isEditMode
            ? 'Update commercial profile & admin details'
            : 'Set up credentials for new partner agency'
        }
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>

          {/* Form card */}
          <View style={styles.formCard}>
            {/* Card header */}
            <View style={styles.cardHeader}>
              <View style={styles.cardIconWrap}>
                <AppIcon name="building" size={18} color={COLORS.textDark} />
              </View>
              <View style={styles.cardHeaderText}>
                <Text style={styles.cardHeaderTitle}>
                  Agency Tenant Configuration
                </Text>
                <Text style={styles.cardHeaderSubtitle}>
                  {isEditMode
                    ? 'Modify agency details below'
                    : 'Fill in all required fields to provision tenant'}
                </Text>
              </View>
            </View>

            {/* ── Agency / Company Name ───────────────────────────────── */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Agency / Company Name{' '}
                <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, errors.firstName && styles.inputError]}
                placeholder="e.g. Apex Digital Solutions"
                placeholderTextColor={COLORS.textMuted}
                value={formData.firstName}
                onChangeText={v => setField('firstName', v)}
                returnKeyType="next"
              />
              {errors.firstName ? (
                <Text style={styles.errorText}>{errors.firstName}</Text>
              ) : null}
            </View>

            {/* ── Owner / Contact Person ──────────────────────────────── */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Owner / Contact Person{' '}
                <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, errors.lastName && styles.inputError]}
                placeholder="e.g. Rohit Sharma"
                placeholderTextColor={COLORS.textMuted}
                value={formData.lastName}
                onChangeText={v => setField('lastName', v)}
                returnKeyType="next"
              />
              {errors.lastName ? (
                <Text style={styles.errorText}>{errors.lastName}</Text>
              ) : null}
            </View>

            {/* ── Official Email ──────────────────────────────────────── */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Official Agency Email{' '}
                <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  errors.email && styles.inputError,
                  isEditMode && styles.inputDisabled,
                ]}
                placeholder="contact@agency.com"
                placeholderTextColor={COLORS.textMuted}
                value={formData.email}
                onChangeText={v => setField('email', v)}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isEditMode}
                returnKeyType="next"
              />
              {isEditMode ? (
                <View style={styles.helperWrap}>
                  <AppIcon name="lock" size={12} color={COLORS.textMuted} />
                  <Text style={styles.helperText}>
                    Agency login email cannot be changed after provisioning.
                  </Text>
                </View>
              ) : null}
              {errors.email ? (
                <Text style={styles.errorText}>{errors.email}</Text>
              ) : null}
            </View>

            {/* ── Phone Number ────────────────────────────────────────── */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                style={styles.input}
                placeholder="+91 98765 43210"
                placeholderTextColor={COLORS.textMuted}
                value={formData.phone}
                onChangeText={v => setField('phone', v)}
                keyboardType="phone-pad"
                returnKeyType="next"
              />
            </View>

            {/* ── Account Status ──────────────────────────────────────── */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Account Status</Text>
              <View style={styles.statusRow}>
                {STATUS_OPTIONS.map(opt => (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.75}
                    onPress={() => setField('status', opt.value)}
                    style={[
                      styles.statusOption,
                      formData.status === opt.value &&
                        styles.statusOptionSelected,
                    ]}>
                    <View
                      style={[
                        styles.statusRadio,
                        formData.status === opt.value &&
                          styles.statusRadioSelected,
                      ]}>
                      {formData.status === opt.value ? (
                        <View style={styles.statusRadioInner} />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.statusOptionText,
                        formData.status === opt.value &&
                          styles.statusOptionTextSelected,
                      ]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* ── Password ────────────────────────────────────────────── */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                {isEditMode ? 'Reset Password (optional)' : 'Initial Password '}
                {!isEditMode && <Text style={styles.required}>*</Text>}
              </Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={[
                    styles.input,
                    styles.passwordInput,
                    errors.password && styles.inputError,
                  ]}
                  placeholder={
                    isEditMode
                      ? 'Leave blank to keep current password'
                      : 'Minimum 8 characters'
                  }
                  placeholderTextColor={COLORS.textMuted}
                  value={formData.password}
                  onChangeText={v => setField('password', v)}
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                />
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setShowPassword(prev => !prev)}
                  style={styles.eyeBtn}>
                  <AppIcon
                    name={showPassword ? 'eye-off' : 'eye'}
                    size={16}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              </View>
              {errors.password ? (
                <Text style={styles.errorText}>{errors.password}</Text>
              ) : null}
            </View>

            {/* ── Action buttons ──────────────────────────────────────── */}
            <View style={styles.btnRow}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => navigation.goBack()}
                disabled={submitting}
                style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleSubmit}
                disabled={submitting}
                style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}>
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <View style={styles.submitBtnContent}>
                    <AppIcon name="check" size={16} color="#FFFFFF" />
                    <Text style={styles.submitBtnText}>
                      {isEditMode ? 'Save Changes' : 'Provision Agency'}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  centeredLoader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
  },

  // ─── Scroll ───────────────────────────────────────────────────────────────
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 48,
  },

  // ─── Form card ────────────────────────────────────────────────────────────
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 20,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    ...SHADOWS.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    gap: 12,
  },
  cardIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardHeaderText: {
    flex: 1,
  },
  cardHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  cardHeaderSubtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // ─── Fields ───────────────────────────────────────────────────────────────
  fieldGroup: {
    marginBottom: 18,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textDark,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  required: {
    color: '#EF4444',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textDark,
    fontWeight: '500',
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FFF5F5',
  },
  inputDisabled: {
    backgroundColor: '#F5F5F5',
    color: COLORS.textMuted,
    borderColor: '#E0E0E0',
  },
  helperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  helperText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  errorText: {
    fontSize: 11,
    color: '#EF4444',
    marginTop: 5,
    fontWeight: '600',
  },

  // ─── Status selector ──────────────────────────────────────────────────────
  statusRow: {
    gap: 8,
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 10,
  },
  statusOptionSelected: {
    borderColor: '#111111',
    backgroundColor: '#F9F9F9',
  },
  statusRadio: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#B0B0B0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusRadioSelected: {
    borderColor: '#111111',
  },
  statusRadioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#111111',
  },
  statusOptionText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
    flex: 1,
  },
  statusOptionTextSelected: {
    color: COLORS.textDark,
    fontWeight: '700',
  },

  // ─── Password ─────────────────────────────────────────────────────────────
  passwordWrap: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 44,
  },
  eyeBtn: {
    position: 'absolute',
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ─── Buttons ──────────────────────────────────────────────────────────────
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textDark,
  },
  submitBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
