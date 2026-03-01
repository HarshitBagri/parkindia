import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { CreditCard, CheckCircle2, ArrowLeft, Wallet, Smartphone, Coins, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { useParking } from '@/contexts/ParkingContext';
import { useAuth } from '@/contexts/AuthContext';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useCredits } from '@/contexts/CreditsContext';

// Generate a valid UUID v4
const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};
import { parkingSpots } from '@/mocks/parkingSpots';
import { Booking, VehicleType } from '@/types/parking';
type PaymentMethodType = 'credits' | 'upi' | 'card' | 'wallet';

const paymentMethods = [
  { id: 'credits' as PaymentMethodType, label: 'Pay with Credits', description: 'Instant & Easy' },
  { id: 'upi' as PaymentMethodType, label: 'UPI', description: 'Pay via UPI' },
  { id: 'card' as PaymentMethodType, label: 'Credit/Debit Card', description: 'Visa, Mastercard, Rupay' },
  { id: 'wallet' as PaymentMethodType, label: 'Digital Wallet', description: 'Paytm, PhonePe, Google Pay' },
];

export default function PaymentScreen() {
  const router = useRouter();
  const { spotId, vehicleType, hours, totalAmount } = useLocalSearchParams();
  const { createBooking } = useParking();
  const { getDefaultVehicle } = useAuth();
  const { isPremium } = useRevenueCat();
  const { colors } = useTheme();
  const { credits, deductCredits, hasEnoughCredits } = useCredits();

  const defaultVehicle = getDefaultVehicle();

  const [selectedPayment, setSelectedPayment] = useState<PaymentMethodType>('credits');
  const [vehicleNumber, setVehicleNumber] = useState(defaultVehicle?.vehicleNumber || '');
  const [processing, setProcessing] = useState(false);

  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [walletPhone, setWalletPhone] = useState('');

  const spot = parkingSpots.find((s) => s.id === spotId);
  const hoursNum = parseInt(hours as string) || 0;
  const amount = parseInt(totalAmount as string) || 0;

  if (!spot) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.error }]}>Invalid parking spot</Text>
      </View>
    );
  }

  const validatePaymentDetails = (): string | null => {
    if (!vehicleNumber.trim()) {
      return 'Please enter your vehicle number';
    }

    if (selectedPayment === 'credits') {
      if (!hasEnoughCredits(amount)) {
        return `Insufficient credits. You have ${credits} credits but need ${amount} credits.`;
      }
      return null;
    }

    if (selectedPayment === 'upi') {
      if (!upiId.trim()) {
        return 'Please enter your UPI ID';
      }
      if (!upiId.includes('@')) {
        return 'Please enter a valid UPI ID (e.g., user@paytm)';
      }
    } else if (selectedPayment === 'card') {
      if (!cardNumber.trim() || cardNumber.replace(/\s/g, '').length < 16) {
        return 'Please enter a valid card number';
      }
      if (!cardExpiry.trim() || !/^\d{2}\/\d{2}$/.test(cardExpiry)) {
        return 'Please enter valid expiry (MM/YY)';
      }
      if (!cardCvv.trim() || cardCvv.length < 3) {
        return 'Please enter valid CVV';
      }
      if (!cardName.trim()) {
        return 'Please enter cardholder name';
      }
    } else if (selectedPayment === 'wallet') {
      if (!walletPhone.trim() || walletPhone.length !== 10) {
        return 'Please enter a valid 10-digit mobile number';
      }
    }

    return null;
  };

  const handlePayment = async () => {
    const error = validatePaymentDetails();
    if (error) {
      Alert.alert('Validation Error', error);
      return;
    }

    if (selectedPayment === 'credits') {
      setProcessing(true);
      try {
        const booking: Booking = {
          id: generateUUID(),
          parkingSpotId: spot.id,
          parkingSpotName: spot.name,
          parkingSpotAddress: spot.address,
          vehicleType: vehicleType as VehicleType,
          vehicleNumber: vehicleNumber.trim().toUpperCase(),
          startTime: new Date(),
          endTime: new Date(Date.now() + hoursNum * 60 * 60 * 1000),
          hours: hoursNum,
          totalAmount: amount,
          status: 'active',
          paymentStatus: 'paid',
          paymentDetails: {
            method: 'credits' as any,
            transactionId: `CRD${Date.now()}`,
            timestamp: new Date(),
          },
        };

        await createBooking(booking);
        console.log('Booking created successfully, now deducting credits');
        
        await deductCredits(amount);
        console.log('Credits deducted successfully');

        setProcessing(false);
        Alert.alert(
          'Booking Confirmed!',
          `${amount} credits deducted. Your parking has been booked!`,
          [
            {
              text: 'OK',
              onPress: () => {
                router.replace({
                  pathname: '/booking-confirmation',
                  params: {
                    bookingId: booking.id,
                    parkingSpotName: booking.parkingSpotName,
                    parkingSpotAddress: booking.parkingSpotAddress,
                    vehicleType: booking.vehicleType,
                    vehicleNumber: booking.vehicleNumber,
                    startTime: booking.startTime.toISOString(),
                    endTime: booking.endTime.toISOString(),
                    totalAmount: booking.totalAmount.toString(),
                  },
                });
              },
            },
          ]
        );
      } catch (err: any) {
        setProcessing(false);
        const errorMsg = err?.message || (typeof err === 'object' ? JSON.stringify(err) : String(err));
        console.error('Payment/booking error:', errorMsg);
        Alert.alert('Payment Failed', errorMsg || 'Please try again');
      }
      return;
    }

    setProcessing(true);

    setTimeout(async () => {
      const transactionId = `TXN${Date.now()}`;
      const paymentDetails = {
        method: selectedPayment,
        transactionId,
        timestamp: new Date(),
        ...(selectedPayment === 'upi' && { upiId }),
        ...(selectedPayment === 'card' && { cardLast4: cardNumber.slice(-4) }),
      };

      const booking: Booking = {
        id: generateUUID(),
        parkingSpotId: spot.id,
        parkingSpotName: spot.name,
        parkingSpotAddress: spot.address,
        vehicleType: vehicleType as VehicleType,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        startTime: new Date(),
        endTime: new Date(Date.now() + hoursNum * 60 * 60 * 1000),
        hours: hoursNum,
        totalAmount: amount,
        status: 'active',
        paymentStatus: 'paid',
        paymentDetails,
      };

      try {
        await createBooking(booking);
        console.log('Booking created successfully:', booking.id);

        setTimeout(() => {
          setProcessing(false);

          Alert.alert(
            'Payment Successful',
            `Transaction ID: ${transactionId}\nAmount: ₹${amount}`,
            [
              {
                text: 'OK',
                onPress: () => {
                  router.replace({
                    pathname: '/booking-confirmation',
                    params: {
                      bookingId: booking.id,
                      parkingSpotName: booking.parkingSpotName,
                      parkingSpotAddress: booking.parkingSpotAddress,
                      vehicleType: booking.vehicleType,
                      vehicleNumber: booking.vehicleNumber,
                      startTime: booking.startTime.toISOString(),
                      endTime: booking.endTime.toISOString(),
                      totalAmount: booking.totalAmount.toString(),
                    },
                  });
                },
              },
            ]
          );
        }, 500);
      } catch (error: any) {
        const errorMsg = error?.message || (typeof error === 'object' ? JSON.stringify(error) : String(error));
        console.error('Failed to create booking:', errorMsg);
        setProcessing(false);
        Alert.alert(
          'Booking Failed',
          errorMsg || 'Payment was successful but booking could not be saved. Please contact support.',
          [{ text: 'OK' }]
        );
      }
    }, 2000);
  };

  const formatCardNumber = (text: string) => {
    const cleaned = text.replace(/\s/g, '');
    const formatted = cleaned.match(/.{1,4}/g)?.join(' ') || cleaned;
    return formatted.slice(0, 19);
  };

  const formatExpiry = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length >= 2) {
      return `${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}`;
    }
    return cleaned;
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Payment</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.bookingSummary, { backgroundColor: colors.surface }]}>
            <Text style={[styles.summaryTitle, { color: colors.text }]}>Booking Summary</Text>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Parking Spot</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>{spot.name}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Vehicle Type</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>{vehicleType}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Duration</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>{hoursNum} hours</Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryTotal, { color: colors.text }]}>Total Amount</Text>
              <Text style={[styles.summaryTotalValue, { color: colors.success }]}>₹{amount}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Vehicle Number</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
              value={vehicleNumber}
              onChangeText={setVehicleNumber}
              placeholder="e.g., DL 01 AB 1234"
              placeholderTextColor={colors.textTertiary}
              autoCapitalize="characters"
            />
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Payment Method</Text>
            <View style={styles.paymentMethods}>
              {paymentMethods.map((method) => {
                const Icon = method.id === 'credits' ? Coins : method.id === 'upi' ? Smartphone : method.id === 'card' ? CreditCard : Wallet;
                return (
                  <TouchableOpacity
                    key={method.id}
                    style={[
                      styles.paymentMethod,
                      selectedPayment === method.id && styles.paymentMethodActive,
                    ]}
                    onPress={() => setSelectedPayment(method.id)}
                  >
                    <View style={styles.paymentMethodLeft}>
                      <View style={[
                        styles.paymentMethodIcon,
                        selectedPayment === method.id && styles.paymentMethodIconActive
                      ]}>
                        <Icon size={24} color={selectedPayment === method.id ? '#2563EB' : '#6B7280'} />
                      </View>
                      <View style={styles.paymentMethodInfo}>
                        <Text
                          style={[
                            styles.paymentMethodLabel,
                            selectedPayment === method.id &&
                            styles.paymentMethodLabelActive,
                          ]}
                        >
                          {method.label}
                        </Text>
                        <Text style={styles.paymentMethodDescription}>
                          {method.description}
                        </Text>
                      </View>
                    </View>
                    {selectedPayment === method.id && (
                      <CheckCircle2 size={20} color="#2563EB" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {selectedPayment === 'upi' && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>UPI Details</Text>
              <TextInput
                style={styles.input}
                value={upiId}
                onChangeText={setUpiId}
                placeholder="Enter UPI ID (e.g., user@paytm)"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <Text style={styles.inputHint}>
                Enter your UPI ID linked to your bank account
              </Text>
            </View>
          )}

          {selectedPayment === 'card' && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Card Details</Text>
              <View style={styles.cardInputs}>
                <TextInput
                  style={styles.input}
                  value={cardNumber}
                  onChangeText={(text) => setCardNumber(formatCardNumber(text))}
                  placeholder="1234 5678 9012 3456"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="numeric"
                  maxLength={19}
                />
                <TextInput
                  style={styles.input}
                  value={cardName}
                  onChangeText={setCardName}
                  placeholder="Cardholder Name"
                  placeholderTextColor="#9CA3AF"
                  autoCapitalize="words"
                />
                <View style={styles.cardRow}>
                  <TextInput
                    style={[styles.input, styles.cardInputSmall]}
                    value={cardExpiry}
                    onChangeText={(text) => setCardExpiry(formatExpiry(text))}
                    placeholder="MM/YY"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                    maxLength={5}
                  />
                  <TextInput
                    style={[styles.input, styles.cardInputSmall]}
                    value={cardCvv}
                    onChangeText={setCardCvv}
                    placeholder="CVV"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                    maxLength={3}
                    secureTextEntry
                  />
                </View>
              </View>
            </View>
          )}

          {selectedPayment === 'credits' && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Credits Balance</Text>
              <View style={[styles.creditsInfo, { backgroundColor: hasEnoughCredits(amount) ? '#D1FAE5' : '#FEE2E2' }]}>
                <View style={styles.creditsBalance}>
                  <Coins size={24} color={hasEnoughCredits(amount) ? '#059669' : '#DC2626'} />
                  <View>
                    <Text style={[styles.creditsBalanceText, { color: hasEnoughCredits(amount) ? '#059669' : '#DC2626' }]}>
                      {credits.toLocaleString()} credits available
                    </Text>
                    <Text style={[styles.creditsNeeded, { color: hasEnoughCredits(amount) ? '#065F46' : '#991B1B' }]}>
                      {hasEnoughCredits(amount)
                        ? `${amount} credits will be deducted`
                        : `Need ${amount - credits} more credits`
                      }
                    </Text>
                  </View>
                </View>
                {!hasEnoughCredits(amount) && (
                  <TouchableOpacity
                    style={styles.buyCreditsButton}
                    onPress={() => router.push('/buy-credits')}
                  >
                    <Plus size={16} color="#fff" />
                    <Text style={styles.buyCreditsButtonText}>Buy Credits</Text>
                  </TouchableOpacity>
                )}
              </View>
              {isPremium && (
                <View style={styles.premiumNote}>
                  <Text style={styles.premiumNoteText}>✓ Premium member - 10% bonus on credit purchases!</Text>
                </View>
              )}
            </View>
          )}

          {selectedPayment === 'wallet' && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Wallet Details</Text>
              <TextInput
                style={styles.input}
                value={walletPhone}
                onChangeText={(text) => setWalletPhone(text.replace(/[^0-9]/g, ''))}
                placeholder="Enter mobile number"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                maxLength={10}
              />
              <Text style={styles.inputHint}>
                Enter mobile number linked to your wallet
              </Text>
            </View>
          )}

          <View style={styles.securityNote}>
            <CreditCard size={20} color="#059669" />
            <Text style={styles.securityNoteText}>
              Your payment information is secure and encrypted
            </Text>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.footerInfo}>
            <Text style={styles.footerLabel}>Total Amount</Text>
            <Text style={styles.footerPrice}>₹{amount}</Text>
          </View>
          <TouchableOpacity
            style={[styles.payButton, processing && styles.payButtonDisabled]}
            onPress={handlePayment}
            disabled={processing}
          >
            {processing ? (
              <View style={styles.processingContainer}>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={styles.payButtonText}>Processing Payment...</Text>
              </View>
            ) : (
              <Text style={styles.payButtonText}>Pay ₹{amount}</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
  scrollContent: {
    padding: 20,
    gap: 24,
  },
  bookingSummary: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    gap: 12,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#111827',
    marginBottom: 8,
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
    textTransform: 'capitalize',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  summaryTotal: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#111827',
  },
  summaryTotalValue: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: '#2563EB',
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#111827',
  },
  paymentMethods: {
    gap: 12,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
  },
  paymentMethodActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  paymentMethodLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  paymentMethodIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentMethodIconActive: {
    backgroundColor: '#DBEAFE',
  },
  paymentMethodInfo: {
    flex: 1,
    gap: 2,
  },
  paymentMethodDescription: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  paymentMethodLabel: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
  },
  paymentMethodLabelActive: {
    color: '#2563EB',
  },
  cardInputs: {
    gap: 12,
  },
  cardRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cardInputSmall: {
    flex: 1,
  },
  inputHint: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: -4,
  },
  processingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#D1FAE5',
    padding: 16,
    borderRadius: 12,
  },
  securityNoteText: {
    flex: 1,
    fontSize: 14,
    color: '#059669',
    fontWeight: '500' as const,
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
  payButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    minWidth: 140,
    alignItems: 'center',
  },
  payButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  creditsInfo: {
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  creditsBalance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  creditsBalanceText: {
    fontSize: 18,
    fontWeight: '700' as const,
  },
  creditsNeeded: {
    fontSize: 14,
    marginTop: 2,
  },
  buyCreditsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  buyCreditsButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#fff',
  },
  premiumNote: {
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  premiumNoteText: {
    fontSize: 13,
    color: '#B45309',
    fontWeight: '500' as const,
  },
  payButtonText: {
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
