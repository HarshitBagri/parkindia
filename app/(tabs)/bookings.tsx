import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Clock, MapPin, Car, AlertCircle, RefreshCw } from 'lucide-react-native';
import { useState } from 'react';
import { useParking } from '@/contexts/ParkingContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Booking } from '@/types/parking';

type TabType = 'active' | 'past';

export default function BookingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { activeBookings, pastBookings, cancelBooking, toggleAutoExtend } = useParking();
  const [selectedTab, setSelectedTab] = useState<TabType>('active');

  const bookings = selectedTab === 'active' ? activeBookings : pastBookings;

  const handleCancelBooking = (bookingId: string) => {
    Alert.alert(
      'Cancel Booking',
      'Are you sure you want to cancel this booking?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => cancelBooking(bookingId)
        },
      ]
    );
  };

  const renderBookingCard = (booking: Booking) => {
    const isActive = booking.status === 'active';
    const startTime = booking.startTime.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const endTime = booking.endTime.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const date = booking.startTime.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    return (
      <View key={booking.id} style={[styles.bookingCard, { backgroundColor: colors.surface }]}>
        <View style={styles.bookingHeader}>
          <View style={styles.bookingHeaderLeft}>
            <Text style={[styles.bookingSpotName, { color: colors.text }]}>{booking.parkingSpotName}</Text>
            <Text style={[styles.bookingId, { color: colors.textTertiary }]}>ID: #{booking.id.slice(-6)}</Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              booking.status === 'active' && { backgroundColor: colors.successLight },
              booking.status === 'completed' && { backgroundColor: colors.primaryLight },
              booking.status === 'cancelled' && { backgroundColor: colors.errorLight },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                booking.status === 'active' && { color: colors.success },
                booking.status === 'completed' && { color: colors.primary },
                booking.status === 'cancelled' && { color: colors.error },
              ]}
            >
              {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
            </Text>
          </View>
        </View>

        <View style={[styles.bookingDetails, { borderBottomColor: colors.borderLight }]}>
          <View style={styles.detailRow}>
            <MapPin size={16} color={colors.textSecondary} />
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>{booking.parkingSpotAddress}</Text>
          </View>

          <View style={styles.detailRow}>
            <Car size={16} color={colors.textSecondary} />
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>
              {booking.vehicleType.toUpperCase()} - {booking.vehicleNumber}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Clock size={16} color={colors.textSecondary} />
            <Text style={[styles.detailText, { color: colors.textSecondary }]}>
              {startTime} - {endTime} • {date}
            </Text>
          </View>

          {isActive && (
            <View style={[styles.autoExtendRow, { borderTopColor: colors.borderLight }]}>
              <View style={styles.autoExtendLeft}>
                <RefreshCw size={16} color={booking.autoExtendEnabled ? colors.primary : colors.textSecondary} />
                <View style={styles.autoExtendTextContainer}>
                  <Text style={[styles.autoExtendLabel, { color: colors.text }]}>Auto-Extend</Text>
                  <Text style={[styles.autoExtendHint, { color: colors.textTertiary }]}>
                    {booking.autoExtendEnabled ? '2x rate on extension' : 'Off - 5x fine if overstay'}
                  </Text>
                </View>
              </View>
              <Switch
                value={booking.autoExtendEnabled ?? false}
                onValueChange={() => toggleAutoExtend(booking.id, booking.autoExtendEnabled ?? false)}
                trackColor={{ false: colors.surfaceSecondary, true: colors.primaryLight }}
                thumbColor={booking.autoExtendEnabled ? colors.primary : colors.textTertiary}
              />
            </View>
          )}
        </View>

        <View style={styles.bookingFooter}>
          <View style={styles.amountContainer}>
            <Text style={[styles.amountLabel, { color: colors.textTertiary }]}>Total</Text>
            <Text style={[styles.amountValue, { color: colors.text }]}>₹{booking.totalAmount}</Text>
          </View>
          {isActive && (
            <TouchableOpacity
              style={[styles.cancelButton, { backgroundColor: colors.errorLight }]}
              onPress={() => handleCancelBooking(booking.id)}
            >
              <Text style={[styles.cancelButtonText, { color: colors.error }]}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: 'My Bookings', headerShown: false }} />

      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>My Bookings</Text>
      </View>

      <View style={[styles.tabs, { backgroundColor: colors.surface }]}>
        <TouchableOpacity
          style={[styles.tab, { backgroundColor: selectedTab === 'active' ? colors.primary : colors.surfaceSecondary }]}
          onPress={() => setSelectedTab('active')}
        >
          <Text
            style={[
              styles.tabText,
              { color: selectedTab === 'active' ? '#fff' : colors.textSecondary },
            ]}
          >
            Active
          </Text>
          {activeBookings.length > 0 && (
            <View style={[styles.tabBadge, { backgroundColor: selectedTab === 'active' ? '#fff' : colors.primary }]}>
              <Text style={[styles.tabBadgeText, { color: selectedTab === 'active' ? colors.primary : '#fff' }]}>{activeBookings.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, { backgroundColor: selectedTab === 'past' ? colors.primary : colors.surfaceSecondary }]}
          onPress={() => setSelectedTab('past')}
        >
          <Text
            style={[
              styles.tabText,
              { color: selectedTab === 'past' ? '#fff' : colors.textSecondary },
            ]}
          >
            Past
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {bookings.length === 0 ? (
          <View style={styles.emptyState}>
            <AlertCircle size={48} color={colors.textTertiary} />
            <Text style={[styles.emptyStateTitle, { color: colors.text }]}>No bookings found</Text>
            <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
              {selectedTab === 'active'
                ? 'Book a parking spot to see it here'
                : 'Your completed bookings will appear here'}
            </Text>
            {selectedTab === 'active' && (
              <TouchableOpacity
                style={[styles.emptyStateButton, { backgroundColor: colors.primary }]}
                onPress={() => router.push('/(tabs)')}
              >
                <Text style={styles.emptyStateButtonText}>Find Parking</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          bookings.map((booking) => renderBookingCard(booking))
        )}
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
    paddingBottom: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: '#111827',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 12,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    gap: 8,
  },
  tabActive: {
    backgroundColor: '#2563EB',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#6B7280',
  },
  tabTextActive: {
    color: '#fff',
  },
  tabBadge: {
    backgroundColor: '#fff',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tabBadgeText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: '#2563EB',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 16,
  },
  bookingCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  bookingHeaderLeft: {
    flex: 1,
  },
  bookingSpotName: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#111827',
    marginBottom: 4,
  },
  bookingId: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeActive: {
    backgroundColor: '#D1FAE5',
  },
  statusBadgeCompleted: {
    backgroundColor: '#E0E7FF',
  },
  statusBadgeCancelled: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  statusTextActive: {
    color: '#059669',
  },
  statusTextCompleted: {
    color: '#4F46E5',
  },
  statusTextCancelled: {
    color: '#DC2626',
  },
  bookingDetails: {
    gap: 12,
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailText: {
    flex: 1,
    fontSize: 14,
    color: '#6B7280',
  },
  bookingFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountContainer: {
    gap: 4,
  },
  amountLabel: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  amountValue: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: '#111827',
  },
  cancelButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#DC2626',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyStateButton: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#2563EB',
  },
  emptyStateButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#fff',
  },
  autoExtendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: 1,
  },
  autoExtendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  autoExtendTextContainer: {
    flex: 1,
  },
  autoExtendLabel: {
    fontSize: 14,
    fontWeight: '500' as const,
  },
  autoExtendHint: {
    fontSize: 11,
    marginTop: 2,
  },
});
