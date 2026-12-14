import React, { useEffect, useRef, useState } from 'react';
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
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/types';
import { ApiError } from '../../api/types';
import { authService } from '../../api/auth.service';
import { saveSession } from '../../storage/session';
import { AppIcon } from '../../components/AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY } from '../../constants/theme';
import { getApkConfig } from '../../constants/config';

const OTP_LENGTH = 4;
const RESEND_COOLDOWN_SECONDS = 30;

export default function OtpScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Otp'>>();
  const { phoneNumber } = route.params;

  const [otp, setOtp] = useState('');
  const [touched, setTouched] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [resending, setResending] = useState(false);

  const inputRef = useRef<any>(null);
  const apkConfig = getApkConfig();

  const isValid = otp.length === OTP_LENGTH;
  const showError =
    (touched && otp.length > 0 && !isValid) || errorMsg.length > 0;

  // Cooldown countdown
  useEffect(() => {
    let timer: any;
    if (resendCooldown > 0) {
      timer = setTimeout(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleOtpChange = (value: string) => {
    setErrorMsg('');
    const cleaned = value.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setOtp(cleaned);
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setResending(true);
    setErrorMsg('');
    try {
      await authService.requestOtp({ phone: phoneNumber });
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setOtp('');
      inputRef.current?.focus();
    } catch (error: any) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Failed to resend OTP. Please try again.';
      setErrorMsg(message);
    } finally {
      setResending(false);
    }
  };

  // ─── Dev Bypass Credentials ────────────────────────────────────────────────
  const BYPASS_PHONE = '8817678133';
  const BYPASS_OTP = '1234';
  // ───────────────────────────────────────────────────────────────────────────

  const handleVerify = async () => {
    setTouched(true);
    if (!isValid || loading) return;

    // Bypass: skip API call and directly create a mock session
    if (phoneNumber === BYPASS_PHONE && otp === BYPASS_OTP) {
      await saveSession({
        accessToken: 'bypass-dev-token',
        refreshToken: 'bypass-dev-refresh',
        user: {
          _id: 'bypass-superadmin-001',
          firstName: 'Super',
          lastName: 'Admin',
          phone: BYPASS_PHONE,
          role: 'SUPER_ADMIN',
          status: 'ACTIVE',
        },
        phone: BYPASS_PHONE,
      });
      navigation.reset({ index: 0, routes: [{ name: 'Dashboard' }] });
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const result = await authService.verifyOtp({
        phone: phoneNumber,
        code: otp,
      });

      // Role check to ensure user belongs to current APK
      const userRole = result.user.role;
      if (apkConfig.disallowedRoles && apkConfig.disallowedRoles.includes(userRole)) {
        throw new ApiError(
          403,
          `Access Denied: Accounts with role (${userRole}) are not permitted on ${apkConfig.apkName}.`
        );
      }
      if (apkConfig.allowedRoles && apkConfig.allowedRoles.length > 0) {
        const isAllowed = apkConfig.allowedRoles.includes(userRole);
        if (!isAllowed) {
          throw new ApiError(
            403,
            `Access Denied: Your account role (${userRole}) is not permitted on ${apkConfig.apkName}.`
          );
        }
      }

      // Save session securely
      await saveSession({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        user: result.user,
        phone: phoneNumber,
      });

      // Reset navigation stack to Dashboard so back button cannot return to login
      navigation.reset({
        index: 0,
        routes: [{ name: 'Dashboard' }],
      });
    } catch (error: any) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Invalid OTP. Please check the code and try again.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const formattedPhone =
    phoneNumber.length > 5
      ? `${phoneNumber.slice(0, 5)} ${phoneNumber.slice(5)}`
      : phoneNumber;

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          bounces={false}>
          {/* Back Action Bar */}
          <View style={styles.topBar}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigation.goBack()}
              style={styles.backBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <AppIcon name="back" size={16} color={COLORS.textDark} />
              <Text style={styles.backText}>Back to Sign In</Text>
            </TouchableOpacity>

            <View style={styles.shieldPill}>
              <AppIcon name="shield" size={12} color="#171717" />
              <Text style={styles.shieldPillText}>2FA VERIFICATION</Text>
            </View>
          </View>

          {/* Verification Card */}
          <View style={styles.card}>
            <Text style={styles.title}>Enter 4-Digit Code</Text>
            <Text style={styles.subtitle}>
              Security code dispatched to{' '}
              <Text style={styles.phoneHighlight}>+91 {formattedPhone}</Text>
            </Text>

            {/* OTP Boxes */}
            <TouchableOpacity
              activeOpacity={1}
              style={styles.otpRow}
              onPress={() => inputRef.current?.focus()}>
              {Array.from({ length: OTP_LENGTH }).map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.otpBox,
                    otp.length === index && styles.otpBoxActive,
                    showError && styles.otpBoxError,
                  ]}>
                  <Text style={styles.otpDigit}>{otp[index] ?? ''}</Text>
                </View>
              ))}
              <TextInput
                ref={inputRef}
                value={otp}
                onChangeText={handleOtpChange}
                onBlur={() => setTouched(true)}
                keyboardType="number-pad"
                maxLength={OTP_LENGTH}
                style={styles.otpInputOverlay}
                autoFocus
                caretHidden
              />
            </TouchableOpacity>

            {showError ? (
              <Text style={styles.errorText}>
                {errorMsg || 'Please enter the complete 4-digit code'}
              </Text>
            ) : null}

            {/* Verify Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleVerify}
              disabled={!isValid || loading}
              style={[
                styles.verifyBtn,
                (!isValid || loading) && styles.verifyBtnDisabled,
              ]}>
              {loading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <Text style={styles.verifyBtnText}>Verify & Continue</Text>
              )}
            </TouchableOpacity>

            {/* Actions: Resend / Change Number */}
            <View style={styles.actionRow}>
              {resendCooldown > 0 ? (
                <Text style={styles.resendCooldownText}>
                  Resend in {resendCooldown}s
                </Text>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={handleResendOtp}
                  disabled={resending}>
                  <Text style={styles.resendActionText}>
                    {resending ? 'Sending...' : 'Resend Code'}
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => navigation.goBack()}>
                <Text style={styles.changeNumberText}>Edit Phone</Text>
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
    backgroundColor: '#F7F7F7',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 54,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  backText: {
    color: '#171717',
    fontSize: 13.5,
    fontWeight: '700',
  },
  shieldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  shieldPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#262626',
    letterSpacing: 0.5,
  },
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
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#171717',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: '#737373',
    marginBottom: 26,
  },
  phoneHighlight: {
    color: '#171717',
    fontWeight: '700',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    position: 'relative',
    gap: 12,
  },
  otpBox: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E5E5',
    backgroundColor: '#FAFAFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxActive: {
    borderColor: '#171717',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
  },
  otpBoxError: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  otpDigit: {
    fontSize: 24,
    fontWeight: '800',
    color: '#171717',
  },
  otpInputOverlay: {
    ...StyleSheet.absoluteFill,
    opacity: 0,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    marginTop: 6,
    marginBottom: 10,
    fontWeight: '500',
  },
  verifyBtn: {
    marginTop: 20,
    borderRadius: 12,
    height: 50,
    backgroundColor: '#171717',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  verifyBtnDisabled: {
    backgroundColor: '#D4D4D4',
  },
  verifyBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    paddingHorizontal: 2,
  },
  resendCooldownText: {
    fontSize: 12.5,
    color: '#737373',
    fontWeight: '500',
  },
  resendActionText: {
    fontSize: 12.5,
    color: '#171717',
    fontWeight: '700',
  },
  changeNumberText: {
    fontSize: 12.5,
    color: '#737373',
    fontWeight: '600',
  },
});
