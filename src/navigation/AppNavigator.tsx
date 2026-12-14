import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import LoginScreen from '../screens/auth/LoginScreen';
import OtpScreen from '../screens/auth/OtpScreen';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import AgencyListScreen from '../screens/agency/AgencyListScreen';
import AgencyFormScreen from '../screens/agency/AgencyFormScreen';
import AgencyDetailScreen from '../screens/agency/AgencyDetailScreen';
import ActivityLogsScreen from '../screens/activity-logs/ActivityLogsScreen';
import RolesScreen from '../screens/roles/RolesScreen';
import RoleFormScreen from '../screens/roles/RoleFormScreen';
import DepartmentsScreen from '../screens/departments/DepartmentsScreen';
import ServicesCatalogScreen from '../screens/services/ServicesCatalogScreen';
import ServiceFormScreen from '../screens/services/ServiceFormScreen';
import SystemSettingsScreen from '../screens/settings/SystemSettingsScreen';
import { getSession } from '../storage/session';
import { COLORS } from '../constants/colors';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList | null>(null);

  useEffect(() => {
    checkInitialSession();
  }, []);

  const checkInitialSession = async () => {
    try {
      const session = await getSession();
      if (session?.accessToken && session.user) {
        setInitialRoute('Dashboard');
      } else {
        setInitialRoute('Login');
      }
    } catch {
      setInitialRoute('Login');
    }
  };

  if (!initialRoute) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}>
        {/* ─── Auth ───────────────────────────────────────────────────── */}
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Otp" component={OtpScreen} />

        {/* ─── Module 1: Super Admin Overview ─────────────────────────── */}
        <Stack.Screen name="Dashboard" component={DashboardScreen} />

        {/* ─── Preserved: Agency Management ───────────────────────────── */}
        <Stack.Screen name="AgencyList" component={AgencyListScreen} />
        <Stack.Screen name="AgencyForm" component={AgencyFormScreen} />
        <Stack.Screen name="AgencyDetail" component={AgencyDetailScreen} />

        {/* ─── Module 2: Activity & Audit Logs ────────────────────────── */}
        <Stack.Screen name="ActivityLogs" component={ActivityLogsScreen} />

        {/* ─── Module 3: Roles & Permissions ──────────────────────────── */}
        <Stack.Screen name="Roles" component={RolesScreen} />
        <Stack.Screen name="RoleForm" component={RoleFormScreen} />

        {/* ─── Module 4: Departments Master ───────────────────────────── */}
        <Stack.Screen name="DepartmentsMaster" component={DepartmentsScreen} />

        {/* ─── Module 5: Services Catalog ─────────────────────────────── */}
        <Stack.Screen name="ServicesCatalog" component={ServicesCatalogScreen} />
        <Stack.Screen name="ServiceForm" component={ServiceFormScreen} />

        {/* ─── Module 6: System Settings ──────────────────────────────── */}
        <Stack.Screen name="SystemSettings" component={SystemSettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
});
