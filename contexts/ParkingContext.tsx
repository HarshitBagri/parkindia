import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useMemo } from 'react';
import { Booking, VehicleType } from '@/types/parking';
import { parkingSpots } from '@/mocks/parkingSpots';
import { supabase } from '@/lib/supabase';
import { useAuth } from './AuthContext';
import { BookingRow } from '@/types/supabase';

export const [ParkingProvider, useParking] = createContextHook(() => {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const [selectedVehicleType, setSelectedVehicleType] = useState<VehicleType | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const bookingsQuery = useQuery({
    queryKey: ['bookings', session?.user?.id],
    queryFn: async () => {
      if (!session?.user?.id) {
        console.log('No session, returning empty bookings');
        return [];
      }

      console.log('Fetching bookings from Supabase for user:', session.user.id);
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching bookings:', error);
        return [];
      }

      console.log('Fetched bookings:', data?.length);
      return (data as BookingRow[]).map((booking) => ({
        id: booking.id,
        parkingSpotId: booking.parking_spot_id,
        parkingSpotName: booking.parking_spot_name,
        parkingSpotAddress: booking.parking_spot_address,
        vehicleType: booking.vehicle_type as VehicleType,
        vehicleNumber: booking.vehicle_number,
        startTime: new Date(booking.start_time),
        endTime: new Date(booking.end_time),
        hours: booking.hours,
        totalAmount: booking.total_amount,
        status: booking.status as 'active' | 'completed' | 'cancelled',
        paymentStatus: booking.payment_status as 'paid' | 'pending' | 'failed',
      }));
    },
    enabled: !!session?.user?.id,
  });

  const createBookingMutation = useMutation({
    mutationFn: async (booking: Booking) => {
      if (!session?.user?.id) {
        console.log('No session, booking not saved to Supabase');
        return booking;
      }

      console.log('Creating booking in Supabase:', booking.id);
      const { data, error } = await supabase
        .from('bookings')
        .insert({
          id: booking.id,
          user_id: session.user.id,
          parking_spot_id: booking.parkingSpotId,
          parking_spot_name: booking.parkingSpotName,
          parking_spot_address: booking.parkingSpotAddress,
          vehicle_type: booking.vehicleType,
          vehicle_number: booking.vehicleNumber,
          start_time: booking.startTime.toISOString(),
          end_time: booking.endTime.toISOString(),
          hours: booking.hours,
          total_amount: booking.totalAmount,
          status: booking.status,
          payment_status: booking.paymentStatus,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating booking:', error);
        throw error;
      }

      console.log('Booking created:', (data as BookingRow)?.id);
      return booking;
    },
    onSuccess: async () => {
      console.log('Invalidating bookings query after creation');
      await queryClient.invalidateQueries({ queryKey: ['bookings', session?.user?.id] });
      console.log('Bookings query invalidated');
    },
  });

  const cancelBookingMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      if (!session?.user?.id) {
        console.log('No session, cannot cancel booking in Supabase');
        return;
      }

      console.log('Cancelling booking in Supabase:', bookingId);
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', bookingId)
        .eq('user_id', session.user.id);

      if (error) {
        console.error('Error cancelling booking:', error);
        throw error;
      }

      console.log('Booking cancelled:', bookingId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings', session?.user?.id] });
    },
  });

  const bookings = useMemo(() => bookingsQuery.data || [], [bookingsQuery.data]);

  const createBooking = async (booking: Booking) => {
    const result = await createBookingMutation.mutateAsync(booking);
    console.log('Booking created, waiting for query update');
    await new Promise(resolve => setTimeout(resolve, 300));
    return result;
  };

  const cancelBooking = (bookingId: string) => {
    cancelBookingMutation.mutate(bookingId);
  };

  const filteredParkingSpots = useMemo(() => {
    let spots = parkingSpots;

    if (selectedVehicleType) {
      spots = spots.filter((spot) =>
        spot.vehicleTypes.includes(selectedVehicleType)
      );
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      spots = spots.filter(
        (spot) =>
          spot.name.toLowerCase().includes(query) ||
          spot.address.toLowerCase().includes(query) ||
          spot.city.toLowerCase().includes(query)
      );
    }

    if (userLocation) {
      spots = spots
        .map((spot) => {
          const distance = calculateDistance(
            userLocation.latitude,
            userLocation.longitude,
            spot.latitude,
            spot.longitude
          );
          return { ...spot, distance };
        })
        .sort((a, b) => (a.distance || 0) - (b.distance || 0));
    }

    return spots;
  }, [selectedVehicleType, searchQuery, userLocation]);

  const activeBookings = useMemo(
    () => bookings.filter((booking) => booking.status === 'active'),
    [bookings]
  );

  const pastBookings = useMemo(
    () =>
      bookings.filter(
        (booking) => booking.status === 'completed' || booking.status === 'cancelled'
      ),
    [bookings]
  );

  return {
    parkingSpots: filteredParkingSpots,
    bookings,
    activeBookings,
    pastBookings,
    selectedVehicleType,
    setSelectedVehicleType,
    searchQuery,
    setSearchQuery,
    userLocation,
    setUserLocation,
    createBooking,
    cancelBooking,
    isLoading: bookingsQuery.isLoading,
  };
});

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
