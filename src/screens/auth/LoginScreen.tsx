import React, { useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/types';
import { ApiError } from '../../api/types';
import { authService } from '../../api/auth.service';
import { AppIcon } from '../../components/AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY } from '../../constants/theme';
import { getApkConfig } from '../../constants/config';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function LoginScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [phone, setPhone] = useState('');
  const [touched, setTouched] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const apkConfig = getApkConfig();

  const digitsOnly = phone.replace(/\D/g, '');
  const isValid = digitsOnly.length === 10;
  const showError =
    (touched && digitsOnly.length > 0 && !isValid) || errorMsg.length > 0;

  // Format: 98260 12345
  const formattedPhone =
    digitsOnly.length > 5
      ? `${digitsOnly.slice(0, 5)} ${digitsOnly.slice(5)}`
      : digitsOnly;

  const handlePhoneChange = (value: string) => {
    setErrorMsg('');
    setPhone(value);
  };

  // ─── Dev Bypass Credentials ────────────────────────────────────────────────
  const BYPASS_PHONE = '8817678133';
  // ───────────────────────────────────────────────────────────────────────────

  const handleSendOtp = async () => {
    setTouched(true);
    if (!isValid || loading) return;

    // Bypass: skip API call and navigate directly to OTP screen
    if (digitsOnly === BYPASS_PHONE) {
      navigation.navigate('Otp', { phoneNumber: digitsOnly });
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      await authService.requestOtp({ phone: digitsOnly });
      navigation.navigate('Otp', { phoneNumber: digitsOnly });
    } catch (error: any) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Failed to send OTP. Please check your network and try again.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          bounces={false}>
          {/* Header Super Admin Branding */}
          <View style={styles.brandingHeader}>
            <View style={styles.logoBadge}>
              <AppIcon name="shield" size={24} color={COLORS.white} />
            </View>
            <View style={styles.brandTextGroup}>
              <View style={styles.badgeRow}>
                <Text style={styles.brandSuperTag}>SUPER ADMIN</Text>
                <View style={styles.rootBadge}>
                  <Text style={styles.rootBadgeText}>ROOT</Text>
                </View>
              </View>
              <Text style={styles.brandTitle}>IntefAI Governance</Text>
              <Text style={styles.brandSubtitle}>
                Master Enterprise Multi-Tenant Administration
              </Text>
            </View>
          </View>

          {/* Login Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Administrator Sign In</Text>
              <Text style={styles.cardDescription}>
                Enter your registered mobile number to authenticate with the platform master console.
              </Text>
            </View>

            {/* Input Label */}
            <Text style={styles.label}>Registered Mobile Number</Text>
            <View style={[styles.inputWrap, showError && styles.inputError]}>
              <View style={styles.countryCodeBadge}>
                <Text style={styles.countryCode}>+91</Text>
              </View>
              <View style={styles.inputIconWrap}>
                <AppIcon name="phone" size={16} color={COLORS.textMuted} />
              </View>
              <TextInput
                style={styles.input}
                value={formattedPhone}
                onChangeText={handlePhoneChange}
                onBlur={() => setTouched(true)}
                placeholder="Enter 10-digit number"
                placeholderTextColor={COLORS.textLight}
                keyboardType="number-pad"
                maxLength={11}
                returnKeyType="done"
              />
            </View>

            {showError && (
              <Text style={styles.errorText}>
                {errorMsg || 'Please enter a valid 10-digit mobile number'}
              </Text>
            )}

            {/* Send OTP Primary Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSendOtp}
              disabled={!isValid || loading}
              style={[
                styles.primaryBtn,
                (!isValid || loading) && styles.primaryBtnDisabled,
              ]}>
              {loading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>Send Verification Code</Text>
              )}
            </TouchableOpacity>

            {/* Security Notice */}
            <View style={styles.securityRow}>
              <AppIcon name="lock" size={13} color={COLORS.textMuted} />
              <Text style={styles.securityText}>
                Encrypted Session • Multi-Tenant RBAC Protected
              </Text>
            </View>
          </View>

          {/* System Footer Info */}
          <View style={styles.footerNoteWrap}>
            <Text style={styles.footerNoteText}>
              Platform Build 2026.11 • Authorized Personnel Only
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },
  body: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 54,
    paddingBottom: 36,
    justifyContent: 'center',
  },
  // ── Branding Header ────────────────────────────────────────────────────────
  brandingHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoBadge: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#171717',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...SHADOWS.md,
  },
  brandTextGroup: {
    alignItems: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  brandSuperTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#737373',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  rootBadge: {
    backgroundColor: '#171717',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  rootBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#171717',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  brandSubtitle: {
    fontSize: 12.5,
    color: '#737373',
    textAlign: 'center',
    fontWeight: '500',
  },

  // ── Login Card ─────────────────────────────────────────────────────────────
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 26,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    ...SHADOWS.md,
  },
  cardHeader: {
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#171717',
    letterSpacing: -0.3,
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: '#737373',
    marginTop: 4,
  },
  label: {
    fontSize: 11.5,
    color: '#404040',
    marginBottom: 8,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
    paddingHorizontal: 12,
    height: 52,
  },
  inputError: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  countryCodeBadge: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    marginRight: 8,
  },
  countryCode: {
    fontSize: 13,
    fontWeight: '800',
    color: '#171717',
  },
  inputIconWrap: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#171717',
    fontWeight: '600',
    paddingVertical: 0,
    height: '100%',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: 8,
    fontWeight: '500',
  },
  primaryBtn: {
    marginTop: 22,
    borderRadius: 12,
    height: 50,
    backgroundColor: '#171717',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  primaryBtnDisabled: {
    backgroundColor: '#D4D4D4',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 6,
  },
  securityText: {
    fontSize: 11.5,
    color: '#737373',
    fontWeight: '500',
  },
  footerNoteWrap: {
    marginTop: 28,
    alignItems: 'center',
  },
  footerNoteText: {
    fontSize: 11,
    color: '#A3A3A3',
    fontWeight: '500',
  },
});
