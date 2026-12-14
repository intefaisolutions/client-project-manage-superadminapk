import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppIcon } from './AppIcon';
import { COLORS, SHADOWS, TYPOGRAPHY } from '../constants/theme';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  onBack?: () => void;
  onMenu?: () => void;
  rightElement?: React.ReactNode;
}

export function ScreenHeader({
  title,
  subtitle,
  badge = 'SUPER ADMIN CONSOLE',
  onBack,
  onMenu,
  rightElement,
}: ScreenHeaderProps) {
  return (
    <View style={styles.headerRoot}>
      {/* Top action row */}
      <View style={styles.topRow}>
        <View style={styles.leftActionWrap}>
          {onMenu ? (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onMenu}
              style={styles.actionBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <AppIcon name="menu" size={18} color={COLORS.textDark} />
            </TouchableOpacity>
          ) : onBack ? (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onBack}
              style={styles.actionBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <AppIcon name="back" size={16} color={COLORS.textDark} />
            </TouchableOpacity>
          ) : null}

          {/* Badge Pill */}
          {badge ? (
            <View style={styles.badgePill}>
              <AppIcon name="shield" size={12} color={COLORS.textDark} />
              <Text style={styles.badgePillText}>{badge}</Text>
            </View>
          ) : null}
        </View>

        {/* Right action element */}
        <View style={styles.rightActionWrap}>
          {rightElement}
        </View>
      </View>

      {/* Title & Subtitle */}
      <View style={styles.titleSection}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRoot: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EBEBEB',
    ...SHADOWS.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  leftActionWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rightActionWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#262626',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  titleSection: {
    marginTop: 2,
  },
  title: {
    color: '#171717',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: '#737373',
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 4,
    lineHeight: 18,
  },
});
