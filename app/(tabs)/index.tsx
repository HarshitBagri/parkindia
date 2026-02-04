import { StyleSheet, Text, View, TextInput, ScrollView, TouchableOpacity, Platform, Alert, Dimensions } from "react-native";
import { Stack, useRouter } from "expo-router";
import { Search, MapPin, Bike, Car, Truck, Star, Bus, List, Map } from "lucide-react-native";
import * as Location from "expo-location";
import MapView, { Marker, Callout } from "react-native-maps";
import { useParking } from "@/contexts/ParkingContext";
import { useTheme } from "@/contexts/ThemeContext";
import { VehicleType } from "@/types/parking";
import { vehicleColors } from "@/constants/colors";
import { useState, useRef, useCallback } from "react";

const vehicleTypes: { type: VehicleType; label: string; icon: any }[] = [
  { type: 'bike', label: 'Bike', icon: Bike },
  { type: 'car', label: 'Car', icon: Car },
  { type: 'auto', label: 'Auto', icon: Bus },
  { type: 'van', label: 'Van', icon: Truck },
];

export default function HomeScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const {
    parkingSpots,
    searchQuery,
    setSearchQuery,
    selectedVehicleType,
    setSelectedVehicleType,
    setUserLocation,
  } = useParking();
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const canShowMap = Platform.OS !== 'web';
  const mapRef = useRef<MapView>(null);

  const requestLocation = async () => {
    if (Platform.OS === 'web') {
      if (navigator.geolocation) {
        setLoadingLocation(true);
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setUserLocation({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            });
            setLoadingLocation(false);
            console.log('Location obtained:', position.coords);
          },
          (error) => {
            console.error('Location error:', error);
            setLoadingLocation(false);
            Alert.alert('Error', 'Could not get your location');
          }
        );
      }
    } else {
      try {
        setLoadingLocation(true);
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Location permission is required');
          setLoadingLocation(false);
          return;
        }
        const location = await Location.getCurrentPositionAsync({});
        setUserLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
        setLoadingLocation(false);
        console.log('Location obtained:', location.coords);
      } catch (error) {
        console.error('Location error:', error);
        setLoadingLocation(false);
        Alert.alert('Error', 'Could not get your location');
      }
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: 'Find Parking', headerShown: false }} />

      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Find Parking</Text>
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>Secure spots across India</Text>
      </View>

      <View style={[styles.searchContainer, { backgroundColor: colors.surface }]}>
        <View style={[styles.searchBar, { backgroundColor: colors.surfaceSecondary }]}>
          <Search size={20} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search by location or area"
            placeholderTextColor={colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <TouchableOpacity
          style={[styles.locationButton, loadingLocation && styles.locationButtonDisabled]}
          onPress={requestLocation}
          disabled={loadingLocation}
        >
          <MapPin size={20} color="#fff" />
        </TouchableOpacity>
        {canShowMap && (
          <TouchableOpacity
            style={[styles.viewToggleButton, viewMode === 'map' && styles.viewToggleButtonActive]}
            onPress={() => setViewMode(viewMode === 'list' ? 'map' : 'list')}
          >
            {viewMode === 'list' ? (
              <Map size={20} color={viewMode === 'list' ? '#2563EB' : '#fff'} />
            ) : (
              <List size={20} color="#fff" />
            )}
          </TouchableOpacity>
        )}
      </View>

      <View style={[styles.filterContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.vehicleButton,
            selectedVehicleType === null && styles.vehicleButtonActive,
          ]}
          onPress={() => setSelectedVehicleType(null)}
        >
          <View style={[
            styles.vehicleIconContainer,
            { backgroundColor: selectedVehicleType === null ? colors.primary : colors.surfaceSecondary },
          ]}>
            <Text style={[styles.vehicleIconText, { color: selectedVehicleType === null ? '#fff' : colors.textSecondary }]}>All</Text>
          </View>
          <Text
            style={[
              styles.vehicleLabel,
              { color: selectedVehicleType === null ? colors.primary : colors.textSecondary },
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        {vehicleTypes.map((vehicle) => {
          const Icon = vehicle.icon;
          const isActive = selectedVehicleType === vehicle.type;
          const colors = vehicleColors[vehicle.type];
          return (
            <TouchableOpacity
              key={vehicle.type}
              style={[
                styles.vehicleButton,
                isActive && styles.vehicleButtonActive,
              ]}
              onPress={() => setSelectedVehicleType(vehicle.type)}
            >
              <View style={[
                styles.vehicleIconContainer,
                { backgroundColor: isActive ? colors.primary : colors.light },
              ]}>
                <Icon
                  size={18}
                  color={isActive ? '#fff' : colors.dark}
                  strokeWidth={2.5}
                />
              </View>
              <Text
                style={[
                  styles.vehicleLabel,
                  isActive && { color: colors.primary },
                ]}
              >
                {vehicle.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {viewMode === 'map' && canShowMap ? (
        <View style={styles.mapContainer}>
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={{
              latitude: 20.5937,
              longitude: 78.9629,
              latitudeDelta: 15,
              longitudeDelta: 15,
            }}
            showsUserLocation
            showsMyLocationButton={false}
          >
            {parkingSpots.map((spot) => {
              const vehicleType = selectedVehicleType || 'car';
              const availableSpots = spot.availableSpots[vehicleType];
              const pricePerHour = spot.pricePerHour[vehicleType];
              const hasAvailability = availableSpots > 0;

              return (
                <Marker
                  key={spot.id}
                  coordinate={{
                    latitude: spot.latitude,
                    longitude: spot.longitude,
                  }}
                  pinColor={hasAvailability ? '#10B981' : '#EF4444'}
                >
                  <Callout onPress={() => router.push(`/parking/${spot.id}`)}>
                    <View style={styles.calloutContainer}>
                      <Text style={styles.calloutTitle}>{spot.name}</Text>
                      <Text style={styles.calloutAddress}>{spot.address}</Text>
                      <View style={styles.calloutStats}>
                        <View style={styles.calloutStatItem}>
                          <Star size={12} color="#F59E0B" fill="#F59E0B" />
                          <Text style={styles.calloutStatText}>{spot.rating}</Text>
                        </View>
                        <Text style={styles.calloutPrice}>₹{pricePerHour}/hr</Text>
                        <Text style={[
                          styles.calloutAvailability,
                          !hasAvailability && styles.calloutAvailabilityFull
                        ]}>
                          {availableSpots} spots
                        </Text>
                      </View>
                      <Text style={styles.calloutCta}>Tap to view details →</Text>
                    </View>
                  </Callout>
                </Marker>
              );
            })}
          </MapView>
          {parkingSpots.length > 0 && (
            <View style={styles.mapOverlay}>
              <Text style={styles.mapOverlayText}>
                {parkingSpots.length} parking spot{parkingSpots.length !== 1 ? 's' : ''} found
              </Text>
            </View>
          )}
        </View>
      ) : (
        <ScrollView
          style={styles.listContainer}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {parkingSpots.length === 0 ? (
            <View style={styles.emptyState}>
              <MapPin size={48} color={colors.textTertiary} />
              <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>No parking spots found</Text>
              <Text style={[styles.emptyStateSubtext, { color: colors.textTertiary }]}>
                Try adjusting your filters or search
              </Text>
            </View>
          ) : (
            parkingSpots.map((spot) => {
              const vehicleType = selectedVehicleType || 'car';
              const availableSpots = spot.availableSpots[vehicleType];
              const totalSpots = spot.totalSpots[vehicleType];
              const pricePerHour = spot.pricePerHour[vehicleType];
              const distance = (spot as any).distance;

              return (
                <TouchableOpacity
                  key={spot.id}
                  style={[styles.parkingCard, { backgroundColor: colors.surface }]}
                  onPress={() => router.push(`/parking/${spot.id}`)}
                >
                  <View style={styles.parkingCardHeader}>
                    <View style={styles.parkingCardHeaderLeft}>
                      <Text style={[styles.parkingCardTitle, { color: colors.text }]}>{spot.name}</Text>
                      <Text style={[styles.parkingCardAddress, { color: colors.textSecondary }]}>{spot.address}</Text>
                    </View>
                    {distance && (
                      <View style={[styles.distanceBadge, { backgroundColor: colors.primaryLight }]}>
                        <Text style={[styles.distanceText, { color: colors.primary }]}>
                          {distance.toFixed(1)} km
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={[styles.parkingCardStats, { borderColor: colors.borderLight }]}>
                    <View style={styles.statItem}>
                      <View style={styles.ratingContainer}>
                        <Star size={14} color="#F59E0B" fill="#F59E0B" />
                        <Text style={[styles.ratingText, { color: colors.text }]}>{spot.rating}</Text>
                      </View>
                    </View>
                    <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                    <View style={styles.statItem}>
                      <Text style={[styles.statValue, { color: colors.text }]}>₹{pricePerHour}</Text>
                      <Text style={[styles.statLabel, { color: colors.textTertiary }]}>/hour</Text>
                    </View>
                    <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                    <View style={styles.statItem}>
                      <Text
                        style={[
                          styles.statValue,
                          { color: availableSpots === 0 ? colors.error : colors.text },
                        ]}
                      >
                        {availableSpots}/{totalSpots}
                      </Text>
                      <Text style={[styles.statLabel, { color: colors.textTertiary }]}>available</Text>
                    </View>
                  </View>

                  <View style={styles.parkingCardFooter}>
                    {spot.features.slice(0, 3).map((feature, index) => (
                      <View key={index} style={[styles.featureBadge, { backgroundColor: colors.surfaceSecondary }]}>
                        <Text style={[styles.featureText, { color: colors.textSecondary }]}>{feature}</Text>
                      </View>
                    ))}
                    {spot.isOpen24Hours && (
                      <View style={[styles.featureBadge, { backgroundColor: colors.successLight }]}>
                        <Text style={[styles.featureTextOpen, { color: colors.success }]}>24/7</Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}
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
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 10,
    backgroundColor: '#fff',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
  },
  locationButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  viewToggleButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  viewToggleButtonActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  vehicleButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  vehicleButtonActive: {
  },
  vehicleIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    backgroundColor: '#F3F4F6',
  },
  vehicleIconContainerActive: {
    backgroundColor: '#2563EB',
  },
  vehicleIconText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: '#6B7280',
  },
  vehicleLabel: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: '#6B7280',
    textAlign: 'center',
  },
  vehicleLabelActive: {
    color: '#2563EB',
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#6B7280',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
  },
  parkingCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  parkingCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  parkingCardHeaderLeft: {
    flex: 1,
  },
  parkingCardTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
    marginBottom: 3,
  },
  parkingCardAddress: {
    fontSize: 13,
    color: '#6B7280',
  },
  distanceBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  distanceText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: '#2563EB',
  },
  parkingCardStats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F3F4F6',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E5E7EB',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#111827',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#111827',
  },
  statValueDanger: {
    color: '#DC2626',
  },
  statLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  parkingCardFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  featureBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  featureBadgeOpen: {
    backgroundColor: '#D1FAE5',
  },
  featureText: {
    fontSize: 12,
    color: '#4B5563',
  },
  featureTextOpen: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600' as const,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  calloutContainer: {
    width: 200,
    padding: 8,
  },
  calloutTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#111827',
    marginBottom: 2,
  },
  calloutAddress: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 6,
  },
  calloutStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  calloutStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  calloutStatText: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: '#111827',
  },
  calloutPrice: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: '#2563EB',
  },
  calloutAvailability: {
    fontSize: 11,
    fontWeight: '500' as const,
    color: '#10B981',
  },
  calloutAvailabilityFull: {
    color: '#EF4444',
  },
  calloutCta: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: '500' as const,
    marginTop: 4,
  },
  mapOverlay: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mapOverlayText: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: '#374151',
    textAlign: 'center',
  },
});
