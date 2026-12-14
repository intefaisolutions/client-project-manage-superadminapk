import React from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { AgencyItem } from '../types/agency.types';
import { AppIcon } from './AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY } from '../constants/theme';

interface DeleteConfirmModalProps {
  visible: boolean;
  agency: AgencyItem | null;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  visible,
  agency,
  submitting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!agency) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Warning Icon */}
          <View style={styles.iconWrap}>
            <AppIcon name="alert" size={24} color="#B91C1C" />
          </View>

          {/* Title */}
          <Text style={styles.title}>Revoke & Delete Agency</Text>

          {/* Body */}
          <Text style={styles.body}>
            Are you sure you want to permanently delete{'\n'}
            <Text style={styles.agencyName}>{agency.firstName}</Text>
            {'\n'}
            <Text style={styles.agencyEmail}>({agency.email})</Text>
          </Text>

          {/* Warning notice */}
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              This action will revoke platform access for all associated staff members and disable agency operations immediately.
            </Text>
          </View>

          {/* Action buttons */}
          <View style={styles.btnRow}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onCancel}
              disabled={submitting}
              style={[styles.btn, styles.cancelBtn]}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onConfirm}
              disabled={submitting}
              style={[
                styles.btn,
                styles.deleteBtn,
                submitting && styles.btnDisabled,
              ]}>
              {submitting ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <AppIcon name="trash" size={14} color="#FFFFFF" />
                  <Text style={styles.deleteBtnText}>Confirm Delete</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingVertical: 26,
    width: '100%',
    maxWidth: 380,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    alignItems: 'center',
    ...SHADOWS.lg,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#171717',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 13,
    color: '#525252',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 14,
  },
  agencyName: {
    color: '#171717',
    fontWeight: '800',
  },
  agencyEmail: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: '#737373',
  },
  warningBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 20,
    width: '100%',
  },
  warningText: {
    fontSize: 11.5,
    color: '#737373',
    fontWeight: '500',
    lineHeight: 17,
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cancelBtn: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#262626',
  },
  deleteBtn: {
    backgroundColor: '#DC2626',
  },
  deleteBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});
