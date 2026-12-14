// AgencyDetailScreen – displays a single agency's details with actions
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useAgencyManagement } from '../../hooks/useAgencyManagement';
import { ScreenHeader } from '../../components/ScreenHeader';
import { AppIcon } from '../../components/AppIcon';
import { COLORS, SHADOWS } from '../../constants/theme';
import { hasPermission } from '../../utils/permissions';

type AgencyDetailRouteProp = RouteProp<RootStackParamList, 'AgencyDetail'>;

type Props = {};

export default function AgencyDetailScreen(props: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<AgencyDetailRouteProp>();
  const { id } = route.params;

  const { getAgencyById, deleteAgency, toggleAgencyStatus } = useAgencyManagement();
  const [agency, setAgency] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getAgencyById(id);
        if (data) {
          setAgency(data);
        } else {
          setError('Agency not found');
        }
      } catch (e: any) {
        setError(e?.message || 'Failed to load agency');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleEdit = () => {
    navigation.navigate('AgencyForm', { id });
  };

  const handleDelete = async () => {
    await deleteAgency(id);
    navigation.goBack();
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.textDark} />
        <Text style={styles.loadingText}>Loading agency...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!agency) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>Agency data unavailable.</Text>
      </View>
    );
  }

  const isActive = agency.status === 'ACTIVE';

  return (
    <View style={styles.root}>
      <ScreenHeader
        title="Agency Details"
        subtitle="Super Admin Console"
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header block */}
        <View style={styles.headerBlock}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{agency.firstName?.slice(0, 2).toUpperCase() || 'AG'}</Text>
          </View>
          <View style={styles.infoBlock}>
            <Text style={styles.agencyName}>{agency.firstName}</Text>
            <View style={styles.ownerRow}>
              <AppIcon name="user" size={12} color="#737373" />
              <Text style={styles.ownerName}>{agency.lastName || 'Owner'}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, isActive ? styles.statusActive : styles.statusInactive]}>
            <View style={[styles.statusDot, isActive ? styles.statusDotActive : styles.statusDotInactive]} />
            <Text style={[styles.statusText, isActive ? styles.statusTextActive : styles.statusTextInactive]}> {agency.status} </Text>
          </View>
        </View>

        {/* Info rows */}
        <View style={styles.infoSection}>
          <View style={styles.infoRow}>
            <AppIcon name="mail" size={13} color="#737373" />
            <Text style={styles.infoText}>{agency.email}</Text>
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

        {/* Action buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            onPress={() => toggleAgencyStatus(agency)}
            style={[styles.actionBtn, styles.actionBtnSecondary]}
          >
            <AppIcon name="power" size={13} color={isActive ? '#737373' : '#15803D'} />
            <Text style={[styles.actionBtnText, isActive ? styles.actionTextSecondary : styles.actionTextActivate]}> {
              isActive ? 'Deactivate' : 'Activate'
            } </Text>
          </TouchableOpacity>
          {hasPermission('MANAGE_AGENCIES') && (
            <>
              <TouchableOpacity onPress={handleEdit} style={[styles.actionBtn, styles.actionBtnSecondary]}>
                <AppIcon name="edit" size={13} color="#171717" />
                <Text style={[styles.actionBtnText, styles.actionTextPrimary]}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDelete} style={[styles.actionBtn, styles.actionBtnDanger]}>
                <AppIcon name="trash" size={13} color="#DC2626" />
                <Text style={[styles.actionBtnText, styles.actionTextDanger]}>Delete</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: COLORS.textDark },
  errorText: { color: '#DC2626', fontSize: 14, marginBottom: 12 },
  backBtn: { padding: 10, backgroundColor: COLORS.primary, borderRadius: 6 },
  backBtnText: { color: '#FFF', fontWeight: '600' },
  emptyText: { color: COLORS.textMuted },
  content: { padding: 20 },
  headerBlock: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  avatar: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#171717', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  avatarText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  infoBlock: { flex: 1 },
  agencyName: { fontSize: 16, fontWeight: '800', color: '#171717' },
  ownerRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  ownerName: { fontSize: 12, color: '#737373' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusActive: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', borderWidth: 1 },
  statusInactive: { backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusDotActive: { backgroundColor: '#15803D' },
  statusDotInactive: { backgroundColor: '#DC2626' },
  statusText: { marginLeft: 4, fontSize: 12, fontWeight: '600' },
  statusTextActive: { color: '#15803D' },
  statusTextInactive: { color: '#DC2626' },
  infoSection: { marginVertical: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  infoText: { fontSize: 13, color: '#525252' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 20 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6 },
  actionBtnSecondary: { backgroundColor: '#F5F5F5', borderWidth: 1, borderColor: '#E5E5E5' },
  actionBtnDanger: { backgroundColor: '#DC2626' },
  actionBtnText: { fontSize: 13, fontWeight: '600' },
  actionTextPrimary: { color: '#171717' },
  actionTextSecondary: { color: '#737373' },
  actionTextActivate: { color: '#15803D' },
  actionTextDanger: { color: '#FFF' },
});
