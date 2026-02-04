export type VehicleType = 'bike' | 'car' | 'auto' | 'van';

export interface ParkingSpot {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  vehicleTypes: VehicleType[];
  pricePerHour: {
    bike: number;
    car: number;
    auto: number;
    van: number;
  };
  availableSpots: {
    bike: number;
    car: number;
    auto: number;
    van: number;
  };
  totalSpots: {
    bike: number;
    car: number;
    auto: number;
    van: number;
  };
  rating: number;
  features: string[];
  isOpen24Hours: boolean;
  openingTime?: string;
  closingTime?: string;
}

export interface PaymentMethod {
  id: string;
  type: 'upi' | 'card' | 'wallet';
  lastUsed?: Date;
  details?: string;
}

export interface PaymentDetails {
  method: 'upi' | 'card' | 'wallet';
  transactionId: string;
  timestamp: Date;
  upiId?: string;
  cardLast4?: string;
}

export interface Booking {
  id: string;
  parkingSpotId: string;
  parkingSpotName: string;
  parkingSpotAddress: string;
  vehicleType: VehicleType;
  vehicleNumber: string;
  startTime: Date;
  endTime: Date;
  hours: number;
  totalAmount: number;
  status: 'active' | 'completed' | 'cancelled';
  paymentStatus: 'paid' | 'pending' | 'failed';
  paymentDetails?: PaymentDetails;
  autoExtendEnabled?: boolean; // If true, 2x rate on extension. If false and overstay, 5x fine.
}
