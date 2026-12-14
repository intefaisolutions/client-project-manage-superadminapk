import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { AgencyItem } from '../types/agency.types';
import { AppIcon } from './AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY } from '../constants/theme';

interface AgencyCardProps {
  agency: AgencyItem;
  onEdit: (agency: AgencyItem) => void;
  onDelete: (agency: AgencyItem) => void;
  onToggleStatus: (agency: AgencyItem) => void;
}

export function AgencyCard({
  agency,
  onEdit,
  onDelete,
  onToggleStatus,
}: AgencyCardProps) {
  const isActive = agency.status === 'ACTIVE';

  const initials = agency.firstName
    ? agency.firstName.slice(0, 2).toUpperCase()
    : 'AG';

  return (
    <View style={styles.card}>
      {/* Top row: avatar + name + status badge */}
      <View style={styles.topRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>

        <View style={styles.nameBlock}>
          <Text style={styles.agencyName} numberOfLines={1}>
            {agency.firstName}
          </Text>
          <View style={styles.ownerRow}>
            <AppIcon name="user" size={12} color="#737373" />
            <Text style={styles.ownerName} numberOfLines={1}>
              {agency.lastName || 'System Owner'}
            </Text>
          </View>
        </View>

        {/* Status badge */}
        <View
          style={[
            styles.statusBadge,
            isActive ? styles.statusActive : styles.statusInactive,
          ]}>
          <View
            style={[
              styles.statusDot,
              isActive ? styles.statusDotActive : styles.statusDotInactive,
            ]}
          />
          <Text
            style={[
              styles.statusText,
              isActive ? styles.statusTextActive : styles.statusTextInactive,
            ]}>
            {agency.status}
          </Text>
        </View>
      </View>

      {/* Info rows with monochrome icons */}
      <View style={styles.infoSection}>
        <View style={styles.infoRow}>
          <AppIcon name="mail" size={13} color="#737373" />
          <Text style={styles.infoText} numberOfLines={1}>
            {agency.email}
          </Text>
        </View>

        {agency.phone ? (
          <View style={styles.infoRow}>
            <AppIcon name="phone" size={13} color="#737373" />
            <Text style={styles.infoText}>{agency.phone}</Text>
          </View>
        ) : null}

        {agency.joinedAt ? (
          <View style={styles.infoRow}>
            <AppIcon name="calendar" size={13} color="#737373" />
            <Text style={styles.infoText}>Joined {agency.joinedAt}</Text>
          </View>
        ) : null}
      </View>

      {/* Action buttons with monochrome icons */}
      <View style={styles.actionRow}>
        {/* Toggle status */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onToggleStatus(agency)}
          style={[styles.actionBtn, styles.actionBtnSecondary]}>
          <AppIcon
            name="power"
            size={13}
            color={isActive ? '#737373' : '#15803D'}
          />
          <Text
            style={[
              styles.actionBtnText,
              isActive ? styles.actionTextSecondary : styles.actionTextActivate,
            ]}>
            {isActive ? 'Deactivate' : 'Activate'}
          </Text>
        </TouchableOpacity>

        {/* Edit */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onEdit(agency)}
          style={[styles.actionBtn, styles.actionBtnSecondary]}>
          <AppIcon name="edit" size={13} color="#171717" />
          <Text style={[styles.actionBtnText, styles.actionTextPrimary]}>
            Edit
          </Text>
        </TouchableOpacity>

        {/* Delete */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => onDelete(agency)}
          style={[styles.actionBtn, styles.actionBtnDanger]}>
          <AppIcon name="trash" size={13} color="#DC2626" />
          <Text style={[styles.actionBtnText, styles.actionTextDanger]}>
            Delete
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    ...SHADOWS.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#171717',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  nameBlock: {
    flex: 1,
  },
  agencyName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#171717',
    letterSpacing: -0.2,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  ownerName: {
    fontSize: 12,
    color: '#737373',
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 5,
  },
  statusActive: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  statusInactive: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statusDotActive: {
    backgroundColor: '#16A34A',
  },
  statusDotInactive: {
    backgroundColor: '#737373',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  statusTextActive: {
    color: '#15803D',
  },
  statusTextInactive: {
    color: '#525252',
  },
  infoSection: {
    gap: 6,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  infoText: {
    fontSize: 12.5,
    color: '#525252',
    fontWeight: '500',
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
  },
  actionBtnSecondary: {
    backgroundColor: '#FAFAFA',
    borderColor: '#E5E5E5',
  },
  actionBtnDanger: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  actionBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  actionTextPrimary: {
    color: '#171717',
  },
  actionTextSecondary: {
    color: '#525252',
  },
  actionTextActivate: {
    color: '#15803D',
  },
  actionTextDanger: {
    color: '#DC2626',
  },
});
