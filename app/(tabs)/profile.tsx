import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Alert, Switch } from "react-native";
import { Stack, useRouter } from "expo-router";
import { User as UserIcon, Phone, Mail, Car, LogOut, Plus, Trash2, CheckCircle, Bell, CreditCard, Clock, Globe, Shield, Info, HelpCircle, Moon, ChevronRight, Crown, Coins } from "lucide-react-native";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRevenueCat } from "@/contexts/RevenueCatContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useCredits } from "@/contexts/CreditsContext";
import { vehicleColors } from "@/constants/colors";
import { VehicleType } from "@/types/parking";

const vehicleIcons: Record<VehicleType, string> = {
  bike: '🏍️',
  car: '🚗',
  auto: '🛺',
  van: '🚐',
};

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout, removeVehicle, setDefaultVehicle } = useAuth();
  const { isPremium } = useRevenueCat();
  const { isDark, setThemeMode, colors } = useTheme();
  const { credits } = useCredits();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [autoExtendEnabled, setAutoExtendEnabled] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => {
            logout();
            router.replace('/welcome');
          },
        },
      ]
    );
  };

  const handleRemoveVehicle = (vehicleNumber: string) => {
    Alert.alert(
      'Remove Vehicle',
      `Are you sure you want to remove ${vehicleNumber}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => removeVehicle(vehicleNumber),
        },
      ]
    );
  };

  const handleSetDefault = (vehicleNumber: string) => {
    setDefaultVehicle(vehicleNumber);
  };

  const handleAutoExtendToggle = (newValue: boolean) => {
    if (newValue) {
      // Enabling auto-extend - show warning about 2x charges
      Alert.alert(
        'Enable Auto-Extend Parking?',
        'When enabled, your parking will automatically extend if time expires.\n\n⚠️ Extended time is charged at 2x the normal rate.\n\n💡 Tip: If auto-extend is OFF and you overstay, you will be liable for a 5x fine.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Enable', onPress: () => setAutoExtendEnabled(true) },
        ]
      );
    } else {
      // Disabling auto-extend - warn about 5x fine
      Alert.alert(
        'Disable Auto-Extend?',
        '⚠️ Warning: If you disable auto-extend and overstay your parking time, you will be liable for a fine of 5x the parking charges.\n\nAre you sure you want to disable it?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Disable', style: 'destructive', onPress: () => setAutoExtendEnabled(false) },
        ]
      );
    }
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Profile', headerShown: false }} />
        <View style={styles.emptyState}>
          <UserIcon size={48} color="#D1D5DB" />
          <Text style={styles.emptyStateText}>Not logged in</Text>
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.loginButtonText}>Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const dynamicStyles = {
    container: { backgroundColor: colors.background },
    surface: { backgroundColor: colors.surface },
    text: { color: colors.text },
    textSecondary: { color: colors.textSecondary },
    border: { borderColor: colors.border },
  };

  return (
    <View style={[styles.container, dynamicStyles.container]}>
      <Stack.Screen options={{ title: 'Profile', headerShown: false }} />

      <View style={[styles.header, dynamicStyles.surface, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, dynamicStyles.text]}>Profile</Text>
        <Text style={[styles.headerSubtitle, dynamicStyles.textSecondary]}>Manage your account</Text>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.profileCard, dynamicStyles.surface]}>
          <View style={styles.avatarContainer}>
            <View style={[styles.avatar, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}>
              <UserIcon size={32} color={colors.primary} strokeWidth={2} />
            </View>
          </View>
          <Text style={[styles.userName, dynamicStyles.text]}>{user.name}</Text>

          <View style={styles.infoContainer}>
            {user.phone ? (
              <View style={[styles.infoRow, { backgroundColor: colors.surfaceSecondary }]}>
                <View style={[styles.infoIcon, dynamicStyles.surface]}>
                  <Phone size={16} color={colors.textSecondary} />
                </View>
                <Text style={[styles.infoText, dynamicStyles.text]}>{user.phone}</Text>
              </View>
            ) : null}
            {user.email ? (
              <View style={[styles.infoRow, { backgroundColor: colors.surfaceSecondary }]}>
                <View style={[styles.infoIcon, dynamicStyles.surface]}>
                  <Mail size={16} color={colors.textSecondary} />
                </View>
                <Text style={[styles.infoText, dynamicStyles.text]}>{user.email}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={[styles.section, dynamicStyles.surface]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, dynamicStyles.text]}>My Vehicles</Text>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: colors.primaryLight }]}
              onPress={() => router.push('/register-vehicle')}
            >
              <Plus size={18} color={colors.primary} strokeWidth={2.5} />
              <Text style={[styles.addButtonText, { color: colors.primary }]}>Add</Text>
            </TouchableOpacity>
          </View>

          {user.vehicles.length === 0 ? (
            <View style={styles.emptyVehicles}>
              <Car size={32} color="#D1D5DB" />
              <Text style={styles.emptyVehiclesText}>No vehicles added</Text>
              <Text style={styles.emptyVehiclesSubtext}>Add a vehicle to start booking</Text>
            </View>
          ) : (
            <View style={styles.vehiclesList}>
              {user.vehicles.map((vehicle, index) => {
                const vColors = vehicleColors[vehicle.vehicleType] || vehicleColors.car;
                const vehicleIcon = vehicleIcons[vehicle.vehicleType] || '🚗';
                return (
                  <View key={index} style={[styles.vehicleCard, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
                    <View style={styles.vehicleCardLeft}>
                      <View style={[styles.vehicleIconCircle, { backgroundColor: vColors.light }]}>
                        <Text style={styles.vehicleEmoji}>{vehicleIcon}</Text>
                      </View>
                      <View style={styles.vehicleInfo}>
                        <Text style={[styles.vehicleNumber, dynamicStyles.text]}>{vehicle.vehicleNumber}</Text>
                        <Text style={[styles.vehicleType, dynamicStyles.textSecondary]}>
                          {vehicle.vehicleType ? vehicle.vehicleType.charAt(0).toUpperCase() + vehicle.vehicleType.slice(1) : 'Vehicle'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.vehicleCardRight}>
                      {vehicle.isDefault ? (
                        <View style={styles.defaultBadge}>
                          <CheckCircle size={14} color="#10B981" />
                          <Text style={styles.defaultBadgeText}>Default</Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.setDefaultButton}
                          onPress={() => handleSetDefault(vehicle.vehicleNumber)}
                        >
                          <Text style={styles.setDefaultButtonText}>Set Default</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleRemoveVehicle(vehicle.vehicleNumber)}
                      >
                        <Trash2 size={18} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        <TouchableOpacity 
          style={[styles.creditsCard, { backgroundColor: '#1E3A5F' }]}
          onPress={() => router.push('/buy-credits')}
          activeOpacity={0.8}
        >
          <View style={styles.creditsLeft}>
            <View style={styles.creditsIconContainer}>
              <Coins size={24} color="#FFD700" />
            </View>
            <View>
              <Text style={styles.creditsLabel}>Credits Balance</Text>
              <Text style={styles.creditsValue}>{credits.toLocaleString()}</Text>
            </View>
          </View>
          <View style={styles.addCreditsButton}>
            <Plus size={16} color="#1E3A5F" strokeWidth={3} />
            <Text style={styles.addCreditsText}>Add</Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.section, dynamicStyles.surface]}>
          <Text style={[styles.sectionTitle, dynamicStyles.text]}>Premium</Text>
          <View style={styles.settingsList}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => router.push('/premium')}
            >
              <View style={styles.settingLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: '#FEF3C7' }]}>
                  <Crown size={20} color="#F59E0B" />
                </View>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingTitle, dynamicStyles.text]}>
                    {isPremium ? 'Premium Member' : 'Upgrade to Premium'}
                  </Text>
                  <Text style={[styles.settingSubtitle, dynamicStyles.textSecondary]}>
                    {isPremium ? 'Manage subscription' : '20% off + exclusive benefits'}
                  </Text>
                </View>
              </View>
              <ChevronRight size={20} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.section, dynamicStyles.surface]}>
          <Text style={[styles.sectionTitle, dynamicStyles.text]}>Settings</Text>
          <View style={styles.settingsList}>
            <View style={[styles.settingItem, { borderBottomColor: colors.borderLight }]}>
              <View style={styles.settingLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: colors.surfaceSecondary }]}>
                  <Bell size={20} color={colors.primary} />
                </View>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingTitle, dynamicStyles.text]}>Notifications</Text>
                  <Text style={[styles.settingSubtitle, dynamicStyles.textSecondary]}>Booking reminders & updates</Text>
                </View>
              </View>
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: colors.border, true: colors.primaryLight }}
                thumbColor={notificationsEnabled ? colors.primary : colors.surfaceSecondary}
              />
            </View>

            <TouchableOpacity style={[styles.settingItem, { borderBottomColor: colors.borderLight }]}>
              <View style={styles.settingLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: colors.surfaceSecondary }]}>
                  <CreditCard size={20} color="#10B981" />
                </View>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingTitle, dynamicStyles.text]}>Payment Methods</Text>
                  <Text style={[styles.settingSubtitle, dynamicStyles.textSecondary]}>Manage saved cards</Text>
                </View>
              </View>
              <ChevronRight size={20} color={colors.textTertiary} />
            </TouchableOpacity>

            <View style={[styles.settingItem, { borderBottomColor: colors.borderLight }]}>
              <View style={styles.settingLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: colors.surfaceSecondary }]}>
                  <Clock size={20} color="#F59E0B" />
                </View>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingTitle, dynamicStyles.text]}>Auto-extend Parking</Text>
                  <Text style={[styles.settingSubtitle, dynamicStyles.textSecondary]}>Extend time automatically</Text>
                </View>
              </View>
              <Switch
                value={autoExtendEnabled}
                onValueChange={handleAutoExtendToggle}
                trackColor={{ false: colors.border, true: '#FCD34D' }}
                thumbColor={autoExtendEnabled ? '#F59E0B' : colors.surfaceSecondary}
              />
            </View>

            <TouchableOpacity style={[styles.settingItem, { borderBottomColor: colors.borderLight }]}>
              <View style={styles.settingLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: colors.surfaceSecondary }]}>
                  <Globe size={20} color="#8B5CF6" />
                </View>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingTitle, dynamicStyles.text]}>Language & Region</Text>
                  <Text style={[styles.settingSubtitle, dynamicStyles.textSecondary]}>English (India)</Text>
                </View>
              </View>
              <ChevronRight size={20} color={colors.textTertiary} />
            </TouchableOpacity>

            <View style={[styles.settingItem, { borderBottomColor: colors.borderLight }]}>
              <View style={styles.settingLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: colors.surfaceSecondary }]}>
                  <Moon size={20} color="#6366F1" />
                </View>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingTitle, dynamicStyles.text]}>Dark Mode</Text>
                  <Text style={[styles.settingSubtitle, dynamicStyles.textSecondary]}>Enable dark theme</Text>
                </View>
              </View>
              <Switch
                value={isDark}
                onValueChange={(value) => setThemeMode(value ? 'dark' : 'light')}
                trackColor={{ false: colors.border, true: '#A5B4FC' }}
                thumbColor={isDark ? '#6366F1' : colors.surfaceSecondary}
              />
            </View>

            <TouchableOpacity style={[styles.settingItem, { borderBottomColor: colors.borderLight }]}>
              <View style={styles.settingLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: colors.surfaceSecondary }]}>
                  <Shield size={20} color="#EF4444" />
                </View>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingTitle, dynamicStyles.text]}>Privacy & Security</Text>
                  <Text style={[styles.settingSubtitle, dynamicStyles.textSecondary]}>Account & password</Text>
                </View>
              </View>
              <ChevronRight size={20} color={colors.textTertiary} />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.settingItem, { borderBottomColor: colors.borderLight }]}>
              <View style={styles.settingLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: colors.surfaceSecondary }]}>
                  <HelpCircle size={20} color="#06B6D4" />
                </View>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingTitle, dynamicStyles.text]}>Help & Support</Text>
                  <Text style={[styles.settingSubtitle, dynamicStyles.textSecondary]}>FAQs & contact us</Text>
                </View>
              </View>
              <ChevronRight size={20} color={colors.textTertiary} />
            </TouchableOpacity>

            <TouchableOpacity style={[styles.settingItem, { borderBottomWidth: 0 }]}>
              <View style={styles.settingLeft}>
                <View style={[styles.settingIconContainer, { backgroundColor: colors.surfaceSecondary }]}>
                  <Info size={20} color={colors.textTertiary} />
                </View>
                <View style={styles.settingInfo}>
                  <Text style={[styles.settingTitle, dynamicStyles.text]}>About</Text>
                  <Text style={[styles.settingSubtitle, dynamicStyles.textSecondary]}>Version 1.0.0</Text>
                </View>
              </View>
              <ChevronRight size={20} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={[styles.logoutButton, dynamicStyles.surface, { borderColor: colors.errorLight }]} onPress={handleLogout}>
          <LogOut size={20} color={colors.error} />
          <Text style={[styles.logoutButtonText, { color: colors.error }]}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: '#111827',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#6B7280',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    gap: 16,
  },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  avatarContainer: {
    marginBottom: 12,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#DBEAFE',
  },
  userName: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: '#111827',
    marginBottom: 12,
  },
  infoContainer: {
    width: '100%',
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#2563EB',
  },
  emptyVehicles: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyVehiclesText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#6B7280',
    marginTop: 12,
  },
  emptyVehiclesSubtext: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 4,
  },
  vehiclesList: {
    gap: 12,
  },
  vehicleCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  vehicleCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  vehicleIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleEmoji: {
    fontSize: 24,
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleNumber: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#111827',
    marginBottom: 2,
  },
  vehicleType: {
    fontSize: 13,
    color: '#6B7280',
  },
  vehicleCardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#D1FAE5',
    borderRadius: 6,
  },
  defaultBadgeText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: '#059669',
  },
  setDefaultButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 6,
  },
  setDefaultButtonText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: '#2563EB',
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  logoutButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#EF4444',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 24,
  },
  loginButton: {
    paddingVertical: 12,
    paddingHorizontal: 32,
    backgroundColor: '#2563EB',
    borderRadius: 12,
  },
  loginButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#fff',
  },
  creditsCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  creditsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  creditsIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  creditsLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 2,
  },
  creditsValue: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
  addCreditsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFD700',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  addCreditsText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: '#1E3A5F',
  },
  settingsList: {
    gap: 0,
    marginTop: 12,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  settingIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#111827',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 12,
    color: '#6B7280',
  },
});
