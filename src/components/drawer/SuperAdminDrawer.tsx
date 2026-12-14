import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { SUPER_ADMIN_DRAWER_ITEMS, DrawerMenuItem } from '../../navigation/navigation.config';
import { AppIcon } from '../AppIcon';
import { SHADOWS } from '../../constants/theme';
import { clearSession, getSession } from '../../storage/session';
import { authService } from '../../api/auth.service';
import { UserProfile } from '../../api/types';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.82, 310);

interface SuperAdminDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeRoute: keyof RootStackParamList;
}

export const SuperAdminDrawer: React.FC<SuperAdminDrawerProps> = ({
  isOpen,
  onClose,
  activeRoute,
}) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    getSession().then((session) => {
      if (session?.user) {
        setUser(session.user);
      }
    });
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
      ]).start();

      const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
        handleClose();
        return true;
      });

      return () => backHandler.remove();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -DRAWER_WIDTH,
          duration: 190,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 190,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isOpen]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -DRAWER_WIDTH,
        duration: 190,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 190,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const handleNavigate = (item: DrawerMenuItem) => {
    handleClose();
    if (activeRoute !== item.route) {
      setTimeout(() => {
        navigation.navigate(item.route as any);
      }, 150);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to exit the Super Admin Console?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          try {
            await authService.logout();
          } catch {
            // ignore
          } finally {
            await clearSession();
            handleClose();
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
            setLoggingOut(false);
          }
        },
      },
    ]);
  };

  if (!isOpen) return null;

  const initials = user?.firstName
    ? `${user.firstName[0]}${user.lastName ? user.lastName[0] : ''}`.toUpperCase()
    : 'SA';

  const displayName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : 'System Admin';

  return (
    <Modal
      transparent
      visible={isOpen}
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent>
      <View style={styles.modalRoot}>
        {/* Backdrop */}
        <TouchableWithoutFeedback onPress={handleClose}>
          <Animated.View
            style={[
              styles.backdrop,
              {
                opacity: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.55],
                }),
              },
            ]}
          />
        </TouchableWithoutFeedback>

        {/* Dark Slate Drawer Container matching Web SuperAdminSidebar */}
        <Animated.View
          style={[
            styles.drawerContent,
            {
              paddingTop: Math.max(insets.top + 12, 24),
              paddingBottom: Math.max(insets.bottom, 10),
              transform: [{ translateX: slideAnim }],
            },
          ]}>
          {/* Brand Header */}
          <View style={styles.header}>
            <View style={styles.brandingRow}>
              <View style={styles.logoBadge}>
                <AppIcon name="shield" size={18} color="#FFFFFF" />
              </View>
              <View style={styles.brandTitleWrap}>
                <View style={styles.appNameRow}>
                  <Text style={styles.appName}>IntefAI Admin</Text>
                  <View style={styles.rootPill}>
                    <Text style={styles.rootPillText}>ROOT</Text>
                  </View>
                </View>
                <Text style={styles.appTagline}>Master Platform Control</Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleClose}
                style={styles.closeBtn}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <AppIcon name="close" size={15} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Navigation Items */}
          <ScrollView
            style={styles.navScroll}
            contentContainerStyle={styles.navScrollContent}
            showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionHeader}>PLATFORM MANAGEMENT</Text>

            {SUPER_ADMIN_DRAWER_ITEMS.map((item) => {
              const isActive = activeRoute === item.route;

              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.8}
                  onPress={() => handleNavigate(item)}
                  style={[styles.navItem, isActive && styles.navItemActive]}>
                  <View style={styles.navItemLeft}>
                    <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
                      <AppIcon
                        name={item.icon}
                        size={16}
                        color={isActive ? '#FFFFFF' : '#94A3B8'}
                      />
                    </View>
                    <Text
                      style={[styles.navItemLabel, isActive && styles.navItemLabelActive]}
                      numberOfLines={1}>
                      {item.name}
                    </Text>
                  </View>

                  {item.badge ? (
                    <View style={[styles.badge, isActive && styles.badgeActive]}>
                      <Text style={[styles.badgeText, isActive && styles.badgeTextActive]}>
                        {item.badge}
                      </Text>
                    </View>
                  ) : !item.isImplemented ? (
                    <View style={styles.soonBadge}>
                      <Text style={styles.soonBadgeText}>Soon</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Cluster Status Pill */}
          <View style={styles.systemStatusBox}>
            <View style={styles.systemStatusDot} />
            <Text style={styles.systemStatusText}>Cluster Status: Optimal (99.98%)</Text>
          </View>

          {/* Footer Section: Admin Profile + Sign Out */}
          <View style={styles.footer}>
            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName} numberOfLines={1}>
                  {displayName}
                </Text>
                <View style={styles.roleRow}>
                  <View style={styles.activeDot} />
                  <Text style={styles.roleText}>SUPER ADMIN</Text>
                </View>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleLogout}
                disabled={loggingOut}
                style={styles.logoutBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <AppIcon name="logout" size={16} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
  },
  drawerContent: {
    width: DRAWER_WIDTH,
    height: SCREEN_HEIGHT,
    backgroundColor: '#0F172A',
    borderRightWidth: 1,
    borderColor: '#1E293B',
    flexDirection: 'column',
    ...SHADOWS.drawer,
  },
  header: {
    paddingHorizontal: 18,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  brandingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  brandTitleWrap: {
    flex: 1,
  },
  appNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  appName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  rootPill: {
    backgroundColor: 'rgba(99, 102, 241, 0.2)',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(129, 140, 248, 0.35)',
  },
  rootPillText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#A5B4FC',
    letterSpacing: 0.5,
  },
  appTagline: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    padding: 7,
    borderRadius: 8,
    backgroundColor: '#1E293B',
  },
  navScroll: {
    flex: 1,
  },
  navScrollContent: {
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 12,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.8,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 4,
    minHeight: 44,
  },
  navItemActive: {
    backgroundColor: '#4F46E5',
  },
  navItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  navItemLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#CBD5E1',
    flex: 1,
  },
  navItemLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  badge: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  badgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
  },
  badgeTextActive: {
    color: '#FFFFFF',
  },
  soonBadge: {
    backgroundColor: 'rgba(148, 163, 184, 0.14)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  soonBadgeText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#64748B',
  },
  systemStatusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 14,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#1E293B',
  },
  systemStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  systemStatusText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#CBD5E1',
  },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    backgroundColor: '#020617',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  roleText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#A5B4FC',
    letterSpacing: 0.4,
  },
  logoutBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#1E293B',
  },
});
