import { StyleSheet, Text, View, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Alert, Animated } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Car, Bike, Bus, Truck, ArrowLeft, ChevronRight, Check, Info } from 'lucide-react-native';
import { useState, useEffect, useRef } from 'react';
import { useAuth, validateIndianVehicleNumber, detectVehicleType } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { VehicleType } from '@/types/parking';
import { vehicleColors } from '@/constants/colors';

const vehicleTypes: { type: VehicleType; label: string; icon: any; examples: string }[] = [
  { type: 'bike', label: 'Bike', icon: Bike, examples: 'Motorcycle, Scooter' },
  { type: 'car', label: 'Car', icon: Car, examples: 'Sedan, Hatchback, SUV' },
  { type: 'auto', label: 'Auto', icon: Bus, examples: 'Auto Rickshaw' },
  { type: 'van', label: 'Van', icon: Truck, examples: 'Van, Mini Truck' },
];

export default function RegisterVehicleScreen() {
  const router = useRouter();
  const { addVehicle } = useAuth();
  const { colors } = useTheme();
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [selectedType, setSelectedType] = useState<VehicleType | null>(null);
  const [detectedType, setDetectedType] = useState<VehicleType | null>(null);
  const [isValidNumber, setIsValidNumber] = useState(false);
  const [formattedNumber, setFormattedNumber] = useState('');
  const [showDetectionInfo, setShowDetectionInfo] = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (detectedType && !selectedType) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [detectedType, selectedType]);

  useEffect(() => {
    if (isValidNumber) {
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }
  }, [isValidNumber]);

  const handleVehicleNumberChange = (text: string) => {
    const upperText = text.toUpperCase();
    setVehicleNumber(upperText);

    const { isValid, formatted } = validateIndianVehicleNumber(upperText);
    setIsValidNumber(isValid);
    setFormattedNumber(formatted);

    if (isValid) {
      const detected = detectVehicleType(upperText);
      setDetectedType(detected);
      if (!selectedType) {
        setSelectedType(detected);
      }
      console.log('Vehicle detected:', detected, 'from number:', upperText);
    } else {
      setDetectedType(null);
    }
  };

  const handleContinue = () => {
    if (!isValidNumber || !selectedType) {
      Alert.alert('Invalid Input', 'Please enter a valid vehicle number and select vehicle type');
      return;
    }

    addVehicle(formattedNumber, selectedType);
    console.log('Vehicle registered:', formattedNumber, selectedType);
    router.back();
  };

  const handleSkip = () => {
    router.replace('/(tabs)');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerShown: false }} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.headerContainer}>
            <Text style={[styles.title, { color: colors.text }]}>Add Your Vehicle</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Enter your vehicle registration number and we will detect the type automatically
            </Text>
          </View>

          <View style={styles.inputSection}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Vehicle Number</Text>
            <View style={[
              styles.vehicleInputContainer,
              isValidNumber && styles.vehicleInputValid,
              vehicleNumber.length > 0 && !isValidNumber && styles.vehicleInputInvalid,
            ]}>
              <TextInput
                style={styles.vehicleInput}
                placeholder="KA01AB1234"
                placeholderTextColor="#9CA3AF"
                value={vehicleNumber}
                onChangeText={handleVehicleNumberChange}
                autoCapitalize="characters"
                maxLength={13}
              />
              {isValidNumber && (
                <View style={styles.validBadge}>
                  <Check size={16} color="#fff" strokeWidth={3} />
                </View>
              )}
            </View>

            {isValidNumber && (
              <Animated.View style={[styles.formattedContainer, { transform: [{ translateY: slideAnim }] }]}>
                <Text style={styles.formattedLabel}>Formatted:</Text>
                <Text style={styles.formattedNumber}>{formattedNumber}</Text>
              </Animated.View>
            )}

            <TouchableOpacity
              style={styles.formatHint}
              onPress={() => setShowDetectionInfo(!showDetectionInfo)}
            >
              <Info size={14} color="#6B7280" />
              <Text style={styles.formatHintText}>
                Formats: MH12AB1234 or BH series (22BH1234AB)
              </Text>
            </TouchableOpacity>
          </View>

          {detectedType && (
            <Animated.View style={[styles.detectionCard, { transform: [{ scale: selectedType === detectedType ? pulseAnim : 1 }] }]}>
              <View style={styles.detectionHeader}>
                <Text style={styles.detectionTitle}>🎯 Auto-Detected</Text>
                <Text style={styles.detectionSubtitle}>Based on your registration number</Text>
              </View>
              <View style={styles.detectedTypeRow}>
                {(() => {
                  const vehicle = vehicleTypes.find(v => v.type === detectedType);
                  const Icon = vehicle?.icon || Car;
                  const colors = vehicleColors[detectedType];
                  return (
                    <>
                      <View style={[styles.detectedIconContainer, { backgroundColor: colors.light }]}>
                        <Icon size={24} color={colors.primary} strokeWidth={2} />
                      </View>
                      <View style={styles.detectedInfo}>
                        <Text style={styles.detectedTypeText}>{vehicle?.label}</Text>
                        <Text style={styles.detectedExamples}>{vehicle?.examples}</Text>
                      </View>
                    </>
                  );
                })()}
              </View>
            </Animated.View>
          )}

          <View style={styles.typeSection}>
            <Text style={styles.typeSectionTitle}>
              {detectedType ? 'Confirm or Change Vehicle Type' : 'Select Vehicle Type'}
            </Text>
            <View style={styles.typeGrid}>
              {vehicleTypes.map((vehicle) => {
                const Icon = vehicle.icon;
                const isSelected = selectedType === vehicle.type;
                const isDetected = detectedType === vehicle.type;
                const colors = vehicleColors[vehicle.type];

                return (
                  <TouchableOpacity
                    key={vehicle.type}
                    style={[
                      styles.typeCard,
                      isSelected && { borderColor: colors.primary, backgroundColor: colors.light },
                    ]}
                    onPress={() => setSelectedType(vehicle.type)}
                    activeOpacity={0.8}
                  >
                    {isDetected && !isSelected && (
                      <View style={styles.suggestedBadge}>
                        <Text style={styles.suggestedText}>Suggested</Text>
                      </View>
                    )}
                    <View style={[
                      styles.typeIconContainer,
                      { backgroundColor: isSelected ? colors.primary : colors.light }
                    ]}>
                      <Icon
                        size={26}
                        color={isSelected ? '#fff' : colors.dark}
                        strokeWidth={2}
                      />
                    </View>
                    <Text style={[
                      styles.typeLabel,
                      isSelected && { color: colors.primary, fontWeight: '700' as const }
                    ]}>
                      {vehicle.label}
                    </Text>
                    {isSelected && (
                      <View style={[styles.selectedCheck, { backgroundColor: colors.primary }]}>
                        <Check size={12} color="#fff" strokeWidth={3} />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>

        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleSkip}
          >
            <Text style={styles.skipButtonText}>Skip for now</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.continueButton,
              (!isValidNumber || !selectedType) && styles.continueButtonDisabled
            ]}
            onPress={handleContinue}
            disabled={!isValidNumber || !selectedType}
            activeOpacity={0.9}
          >
            <Text style={styles.continueButtonText}>Add Vehicle</Text>
            <ChevronRight size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 140,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerContainer: {
    marginBottom: 28,
  },
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: '#0F172A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    lineHeight: 22,
  },
  inputSection: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#374151',
    marginBottom: 10,
  },
  vehicleInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  vehicleInputValid: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  vehicleInputInvalid: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  vehicleInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600' as const,
    color: '#111827',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  validBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formattedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  formattedLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  formattedNumber: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#10B981',
    letterSpacing: 1,
  },
  formatHint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 6,
  },
  formatHintText: {
    fontSize: 12,
    color: '#6B7280',
  },
  detectionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E0F2FE',
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  detectionHeader: {
    marginBottom: 12,
  },
  detectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#0369A1',
  },
  detectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  detectedTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detectedIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detectedInfo: {
    flex: 1,
  },
  detectedTypeText: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#111827',
  },
  detectedExamples: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  typeSection: {
    marginTop: 4,
  },
  typeSectionTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#374151',
    marginBottom: 14,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  typeCard: {
    width: '47%',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    position: 'relative',
  },
  suggestedBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#0EA5E9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  suggestedText: {
    fontSize: 10,
    fontWeight: '600' as const,
    color: '#fff',
  },
  typeIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  typeLabel: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: '#374151',
  },
  selectedCheck: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    paddingBottom: 40,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    flexDirection: 'row',
    gap: 12,
  },
  skipButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  skipButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#64748B',
  },
  continueButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E3A5F',
    borderRadius: 14,
    paddingVertical: 16,
    gap: 6,
  },
  continueButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#fff',
  },
});
