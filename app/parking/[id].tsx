import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { MapPin, Star, Clock, Shield, ArrowLeft } from 'lucide-react-native';
import MapView, { Marker } from 'react-native-maps';
import { useState } from 'react';
import { useParking } from '@/contexts/ParkingContext';
import { useTheme } from '@/contexts/ThemeContext';
import { parkingSpots } from '@/mocks/parkingSpots';
import { VehicleType } from '@/types/parking';

const vehicleTypeLabels: Record<VehicleType, string> = {
  bike: 'Bike',
  car: 'Car',
  auto: 'Auto Rickshaw',
  van: 'Van',
};

export default function ParkingDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { colors } = useTheme();
  const { selectedVehicleType } = useParking();
  const [selectedType, setSelectedType] = useState<VehicleType>(
    selectedVehicleType || 'car'
  );
  const [hours, setHours] = useState('2');

  const spot = parkingSpots.find((s) => s.id === id);

  if (!spot) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.error }]}>Parking spot not found</Text>
      </View>
    );
  }

  const pricePerHour = spot.pricePerHour[selectedType];
  const availableSpots = spot.availableSpots[selectedType];
  const totalSpots = spot.totalSpots[selectedType];
  const hoursNum = parseInt(hours) || 0;
  const totalAmount = pricePerHour * hoursNum;

  const handleBookNow = () => {
    if (hoursNum <= 0) {
      Alert.alert('Invalid Hours', 'Please enter valid number of hours');
      return;
    }
    if (availableSpots === 0) {
      Alert.alert('No Spots Available', 'This parking spot is full');
      return;
    }
    router.push({
      pathname: '/payment',
      params: {
        spotId: spot.id,
        vehicleType: selectedType,
        hours: hoursNum.toString(),
        totalAmount: totalAmount.toString(),
      },
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Parking Details</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {Platform.OS !== 'web' ? (
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: spot.latitude,
                longitude: spot.longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
            >
              <Marker
                coordinate={{
                  latitude: spot.latitude,
                  longitude: spot.longitude,
                }}
                title={spot.name}
              />
            </MapView>
          ) : (
            <View style={styles.mapPlaceholder}>
              <MapPin size={48} color="#9CA3AF" />
              <Text style={styles.mapPlaceholderText}>Map View</Text>
            </View>
          )}

          <View style={styles.content}>
            <View style={styles.titleSection}>
              <View style={styles.titleLeft}>
                <Text style={styles.title}>{spot.name}</Text>
                <View style={styles.ratingRow}>
                  <Star size={16} color="#F59E0B" fill="#F59E0B" />
                  <Text style={styles.ratingText}>{spot.rating}</Text>
                </View>
              </View>
              {spot.isOpen24Hours && (
                <View style={styles.openBadge}>
                  <Clock size={14} color="#059669" />
                  <Text style={styles.openBadgeText}>24/7</Text>
                </View>
              )}
            </View>

            <View style={styles.addressSection}>
              <MapPin size={18} color="#6B7280" />
              <Text style={styles.addressText}>{spot.address}</Text>
            </View>

            <View style={styles.featuresSection}>
              <Text style={styles.sectionTitle}>Features</Text>
              <View style={styles.featuresGrid}>
                {spot.features.map((feature, index) => (
                  <View key={index} style={styles.featureItem}>
                    <Shield size={16} color="#2563EB" />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.vehicleTypeSection}>
              <Text style={styles.sectionTitle}>Select Vehicle Type</Text>
              <View style={styles.vehicleTypeGrid}>
                {(Object.keys(spot.pricePerHour) as VehicleType[])
                  .filter((type) => spot.vehicleTypes.includes(type))
                  .map((type) => {
                    const isSelected = selectedType === type;
                    const available = spot.availableSpots[type];
                    const price = spot.pricePerHour[type];

                    return (
                      <TouchableOpacity
                        key={type}
                        style={[
                          styles.vehicleTypeCard,
                          isSelected && styles.vehicleTypeCardActive,
                        ]}
                        onPress={() => setSelectedType(type)}
                      >
                        <Text
                          style={[
                            styles.vehicleTypeLabel,
                            isSelected && styles.vehicleTypeLabelActive,
                          ]}
                        >
                          {vehicleTypeLabels[type]}
                        </Text>
                        <Text
                          style={[
                            styles.vehicleTypePrice,
                            isSelected && styles.vehicleTypePriceActive,
                          ]}
                        >
                          ₹{price}/hr
                        </Text>
                        <Text
                          style={[
                            styles.vehicleTypeAvailable,
                            available === 0 && styles.vehicleTypeUnavailable,
                          ]}
                        >
                          {available} available
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>
            </View>

            <View style={styles.durationSection}>
              <Text style={styles.sectionTitle}>Duration (Hours)</Text>
              <TextInput
                style={styles.durationInput}
                value={hours}
                onChangeText={setHours}
                keyboardType="numeric"
                placeholder="Enter hours"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View style={styles.summarySection}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Price per hour</Text>
                <Text style={styles.summaryValue}>₹{pricePerHour}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Duration</Text>
                <Text style={styles.summaryValue}>{hoursNum} hours</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryRow}>
                <Text style={styles.summaryTotal}>Total Amount</Text>
                <Text style={styles.summaryTotalValue}>₹{totalAmount}</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <View style={styles.footerInfo}>
          <Text style={styles.footerLabel}>Total</Text>
          <Text style={styles.footerPrice}>₹{totalAmount}</Text>
        </View>
        <TouchableOpacity
          style={[
            styles.bookButton,
            availableSpots === 0 && styles.bookButtonDisabled,
          ]}
          onPress={handleBookNow}
          disabled={availableSpots === 0}
        >
          <Text style={styles.bookButtonText}>
            {availableSpots === 0 ? 'Full' : 'Book Now'}
          </Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#111827',
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: 200,
  },
  mapPlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapPlaceholderText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
  },
  content: {
    padding: 20,
    gap: 24,
  },
  titleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleLeft: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: '#111827',
    marginBottom: 8,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
  },
  openBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  openBadgeText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#059669',
  },
  addressSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  addressText: {
    flex: 1,
    fontSize: 15,
    color: '#6B7280',
    lineHeight: 22,
  },
  featuresSection: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#111827',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  featureText: {
    fontSize: 14,
    color: '#1E40AF',
    fontWeight: '500' as const,
  },
  vehicleTypeSection: {
    gap: 12,
  },
  vehicleTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  vehicleTypeCard: {
    flex: 1,
    minWidth: 150,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    gap: 4,
  },
  vehicleTypeCardActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  vehicleTypeLabel: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
  },
  vehicleTypeLabelActive: {
    color: '#2563EB',
  },
  vehicleTypePrice: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: '#111827',
    marginTop: 4,
  },
  vehicleTypePriceActive: {
    color: '#2563EB',
  },
  vehicleTypeAvailable: {
    fontSize: 12,
    color: '#059669',
    marginTop: 4,
  },
  vehicleTypeUnavailable: {
    color: '#DC2626',
  },
  durationSection: {
    gap: 12,
  },
  durationInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#111827',
  },
  summarySection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 15,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#111827',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 4,
  },
  summaryTotal: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: '#111827',
  },
  summaryTotalValue: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: '#2563EB',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  footerInfo: {
    flex: 1,
  },
  footerLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  footerPrice: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: '#111827',
  },
  bookButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 140,
    alignItems: 'center',
  },
  bookButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  bookButtonText: {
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
