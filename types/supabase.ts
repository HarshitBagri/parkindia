export type VehicleType = 'bike' | 'car' | 'auto' | 'van';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          phone: string;
          email: string | null;
          apple_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          phone: string;
          email?: string | null;
          apple_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          phone?: string;
          email?: string | null;
          apple_user_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      vehicles: {
        Row: {
          id: string;
          user_id: string;
          vehicle_number: string;
          vehicle_type: VehicleType;
          is_default: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          vehicle_number: string;
          vehicle_type: VehicleType;
          is_default?: boolean;
          created_at?: string;
        };
        Update: {
          vehicle_number?: string;
          vehicle_type?: VehicleType;
          is_default?: boolean;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          id: string;
          user_id: string;
          parking_spot_id: string;
          parking_spot_name: string;
          parking_spot_address: string;
          vehicle_type: VehicleType;
          vehicle_number: string;
          start_time: string;
          end_time: string;
          hours: number;
          total_amount: number;
          status: 'active' | 'completed' | 'cancelled';
          payment_status: 'paid' | 'pending' | 'failed';
          auto_extend_enabled: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          parking_spot_id: string;
          parking_spot_name: string;
          parking_spot_address: string;
          vehicle_type: VehicleType;
          vehicle_number: string;
          start_time: string;
          end_time: string;
          hours: number;
          total_amount: number;
          status?: 'active' | 'completed' | 'cancelled';
          payment_status?: 'paid' | 'pending' | 'failed';
          auto_extend_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: 'active' | 'completed' | 'cancelled';
          payment_status?: 'paid' | 'pending' | 'failed';
          auto_extend_enabled?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      parking_spots: {
        Row: {
          id: string;
          name: string;
          address: string;
          city: string;
          latitude: number;
          longitude: number;
          vehicle_types: VehicleType[];
          price_per_hour_bike: number;
          price_per_hour_car: number;
          price_per_hour_auto: number;
          price_per_hour_van: number;
          available_spots_bike: number;
          available_spots_car: number;
          available_spots_auto: number;
          available_spots_van: number;
          total_spots_bike: number;
          total_spots_car: number;
          total_spots_auto: number;
          total_spots_van: number;
          rating: number;
          features: string[];
          is_open_24_hours: boolean;
          opening_time: string | null;
          closing_time: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          address: string;
          city: string;
          latitude: number;
          longitude: number;
          vehicle_types: VehicleType[];
          price_per_hour_bike?: number;
          price_per_hour_car?: number;
          price_per_hour_auto?: number;
          price_per_hour_van?: number;
          available_spots_bike?: number;
          available_spots_car?: number;
          available_spots_auto?: number;
          available_spots_van?: number;
          total_spots_bike?: number;
          total_spots_car?: number;
          total_spots_auto?: number;
          total_spots_van?: number;
          rating?: number;
          features?: string[];
          is_open_24_hours?: boolean;
          opening_time?: string | null;
          closing_time?: string | null;
          created_at?: string;
        };
        Update: {
          name?: string;
          address?: string;
          available_spots_bike?: number;
          available_spots_car?: number;
          available_spots_auto?: number;
          available_spots_van?: number;
          rating?: number;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Vehicle = Database['public']['Tables']['vehicles']['Row'];
export type BookingRow = Database['public']['Tables']['bookings']['Row'];
export type ParkingSpotRow = Database['public']['Tables']['parking_spots']['Row'];
