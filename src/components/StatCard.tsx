import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppIcon, AppIconName } from './AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY } from '../constants/theme';

interface StatCardProps {
  label: string;
  value: number | string;
  icon?: AppIconName;
  change?: string;
  accentColor?: string;
  bgColor?: string;
  minWidth?: number;
}

export function StatCard({
  label,
  value,
  icon,
  change,
  accentColor = '#171717',
  bgColor = '#FFFFFF',
  minWidth = 115,
}: StatCardProps) {
  return (
    <View style={[styles.card, { backgroundColor: bgColor, minWidth }]}>
      {icon ? (
        <View style={styles.topRow}>
          <Text style={[styles.value, { color: accentColor }]}>{value}</Text>
          <View style={styles.iconWrap}>
            <AppIcon name={icon} size={15} color="#525252" />
          </View>
        </View>
      ) : (
        <Text style={[styles.value, { color: accentColor }]}>{value}</Text>
      )}

      <Text style={styles.label} numberOfLines={1}>{label}</Text>

      {change ? (
        <Text style={styles.changeText} numberOfLines={1}>{change}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginRight: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAEAEA',
    ...SHADOWS.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconWrap: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  value: {
    fontSize: 22,
    fontWeight: '800',
    color: '#171717',
    letterSpacing: -0.4,
  },
  label: {
    fontSize: 11,
    color: '#737373',
    fontWeight: '700',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  changeText: {
    fontSize: 10,
    color: '#16A34A',
    fontWeight: '600',
    marginTop: 4,
  },
});
