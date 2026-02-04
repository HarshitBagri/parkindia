import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { CheckCircle2, MapPin, Clock, Car } from 'lucide-react-native';
import { useParking } from '@/contexts/ParkingContext';
import { useTheme } from '@/contexts/ThemeContext';

export default function BookingConfirmationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { colors } = useTheme();
  const { bookings } = useParking();

  const bookingFromList = bookings.find((b) => b.id === params.bookingId);

  const booking = bookingFromList || {
    id: params.bookingId as string,
    parkingSpotName: params.parkingSpotName as string,
    parkingSpotAddress: params.parkingSpotAddress as string,
    vehicleType: params.vehicleType as string,
    vehicleNumber: params.vehicleNumber as string,
    startTime: new Date(params.startTime as string),
    endTime: new Date(params.endTime as string),
    totalAmount: parseInt(params.totalAmount as string),
  };

  if (!booking.id) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.error }]}>Booking not found</Text>
      </View>
    );
  }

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
    month: 'long',
    year: 'numeric',
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.content}>
        <View style={[styles.successIcon, { backgroundColor: colors.successLight }]}>
          <CheckCircle2 size={64} color={colors.success} />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>Booking Confirmed!</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Your parking spot has been reserved successfully
        </Text>

        <View style={[styles.bookingCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.bookingHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.bookingId, { color: colors.primary }]}>Booking ID: #{booking.id.slice(-6)}</Text>
          </View>

          <View style={styles.detailsSection}>
            <View style={styles.detailRow}>
              <MapPin size={20} color={colors.textSecondary} />
              <View style={styles.detailContent}>
                <Text style={[styles.detailLabel, { color: colors.textTertiary }]}>Location</Text>
                <Text style={[styles.detailValue, { color: colors.text }]}>{booking.parkingSpotName}</Text>
                <Text style={[styles.detailSubValue, { color: colors.textSecondary }]}>
                  {booking.parkingSpotAddress}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Car size={20} color={colors.textSecondary} />
              <View style={styles.detailContent}>
                <Text style={[styles.detailLabel, { color: colors.textTertiary }]}>Vehicle Details</Text>
                <Text style={[styles.detailValue, { color: colors.text }]}>
                  {String(booking.vehicleType).toUpperCase()} - {booking.vehicleNumber}
                </Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Clock size={20} color={colors.textSecondary} />
              <View style={styles.detailContent}>
                <Text style={[styles.detailLabel, { color: colors.textTertiary }]}>Duration</Text>
                <Text style={[styles.detailValue, { color: colors.text }]}>
                  {startTime} - {endTime}
                </Text>
                <Text style={[styles.detailSubValue, { color: colors.textSecondary }]}>{date}</Text>
              </View>
            </View>
          </View>

          <View style={[styles.amountSection, { borderTopColor: colors.border }]}>
            <Text style={[styles.amountLabel, { color: colors.text }]}>Total Paid</Text>
            <Text style={[styles.amountValue, { color: colors.success }]}>₹{booking.totalAmount}</Text>
          </View>
        </View>

        <View style={[styles.infoBox, { backgroundColor: colors.primaryLight }]}>
          <Text style={[styles.infoText, { color: colors.primary }]}>
            Please arrive within 15 minutes of your booking time. Show this confirmation at the parking entrance.
          </Text>
        </View>
      </View>

      <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.secondaryButton, { backgroundColor: colors.surfaceSecondary }]}
          onPress={() => router.push('/(tabs)/bookings')}
        >
          <Text style={[styles.secondaryButtonText, { color: colors.text }]}>View Bookings</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: colors.primary }]}
          onPress={() => router.push('/(tabs)')}
        >
          <Text style={styles.primaryButtonText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 80,
    alignItems: 'center',
  },
  successIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
  },
  bookingCard: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  bookingHeader: {
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginBottom: 20,
  },
  bookingId: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#2563EB',
  },
  detailsSection: {
    gap: 20,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 12,
  },
  detailContent: {
    flex: 1,
    gap: 4,
  },
  detailLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
  },
  detailSubValue: {
    fontSize: 14,
    color: '#6B7280',
  },
  amountSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  amountLabel: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
  },
  amountValue: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: '#059669',
  },
  infoBox: {
    width: '100%',
    backgroundColor: '#DBEAFE',
    padding: 16,
    borderRadius: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#1E40AF',
    textAlign: 'center',
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  secondaryButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
  },
  primaryButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#fff',
  },
  errorText: {
    fontSize: 16,
    color: '#DC2626',
    textAlign: 'center',
    marginTop: 40,
  },
});
