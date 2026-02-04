import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { ArrowLeft, Check, Crown, Zap, Shield, Clock } from 'lucide-react-native';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { LinearGradient } from 'expo-linear-gradient';
import { PurchasesPackage } from 'react-native-purchases';

const benefits = [
  { icon: Zap, title: '20% Off All Parking', description: 'Save on every booking' },
  { icon: Clock, title: 'Priority Support', description: 'Get help faster' },
  { icon: Shield, title: 'Extended Grace Period', description: '15 min extra checkout time' },
  { icon: Crown, title: 'Premium Badge', description: 'Stand out in the community' },
];

export default function PremiumScreen() {
  const router = useRouter();
  const { offerings, isPremium, purchase, isPurchasing, restore, isRestoring } = useRevenueCat();

  console.log('All offerings:', offerings?.all);
  console.log('Current offering:', offerings?.current);
  console.log('Available packages:', offerings?.current?.availablePackages);

  const monthlyPackage = offerings?.current?.availablePackages.find(
    (pkg) => pkg.identifier === '$rc_monthly' || pkg.identifier.includes('monthly')
  ) || offerings?.current?.availablePackages[0];

  const handlePurchase = async () => {
    if (!monthlyPackage) {
      Alert.alert('Error', 'Subscription not available. Please try again later.');
      return;
    }

    try {
      await purchase(monthlyPackage);
      Alert.alert(
        'Welcome to Premium!',
        'You now have access to all premium benefits.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error: any) {
      if (error.code !== 'PURCHASE_CANCELLED') {
        Alert.alert('Purchase Failed', error.message || 'Please try again');
      }
    }
  };

  const handleRestore = async () => {
    try {
      await restore();
      Alert.alert('Restore Complete', 'Your purchases have been restored.');
    } catch (error: any) {
      Alert.alert('Restore Failed', error.message || 'No purchases found to restore');
    }
  };

  const formatPrice = (pkg: PurchasesPackage): string => {
    const product = pkg.product;
    return product.priceString;
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <LinearGradient
        colors={['#3B82F6', '#1E40AF']}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <View style={styles.crownIcon}>
            <Crown size={40} color="#FCD34D" fill="#FCD34D" />
          </View>
          <Text style={styles.headerTitle}>Premium Membership</Text>
          <Text style={styles.headerSubtitle}>
            Unlock unlimited benefits
          </Text>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isPremium && (
          <View style={styles.premiumBadge}>
            <Crown size={20} color="#059669" />
            <Text style={styles.premiumBadgeText}>You&apos;re a Premium Member!</Text>
          </View>
        )}

        <View style={styles.benefitsSection}>
          <Text style={styles.sectionTitle}>What You Get</Text>
          {benefits.map((benefit, index) => (
            <View key={index} style={styles.benefitCard}>
              <View style={styles.benefitIconContainer}>
                <benefit.icon size={24} color="#2563EB" />
              </View>
              <View style={styles.benefitContent}>
                <Text style={styles.benefitTitle}>{benefit.title}</Text>
                <Text style={styles.benefitDescription}>{benefit.description}</Text>
              </View>
              <View style={styles.checkIcon}>
                <Check size={20} color="#059669" />
              </View>
            </View>
          ))}
        </View>

        {monthlyPackage && !isPremium && (
          <View style={styles.pricingSection}>
            <Text style={styles.sectionTitle}>Choose Your Plan</Text>
            <View style={styles.pricingCard}>
              <View style={styles.pricingHeader}>
                <Text style={styles.pricingTitle}>Monthly Premium</Text>
                <View style={styles.pricingBadge}>
                  <Text style={styles.pricingBadgeText}>Best Value</Text>
                </View>
              </View>
              <View style={styles.pricingAmount}>
                <Text style={styles.price}>{formatPrice(monthlyPackage)}</Text>
                <Text style={styles.pricePeriod}>/month</Text>
              </View>
              <Text style={styles.pricingDescription}>
                Cancel anytime. No hidden fees.
              </Text>
            </View>
          </View>
        )}

        {!isPremium && (
          <View style={styles.termsSection}>
            <Text style={styles.termsText}>
              Subscription automatically renews unless cancelled at least 24 hours before the end of the current period.
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {!isPremium && monthlyPackage && (
          <TouchableOpacity
            style={[styles.subscribeButton, isPurchasing && styles.subscribeButtonDisabled]}
            onPress={handlePurchase}
            disabled={isPurchasing}
          >
            {isPurchasing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Crown size={20} color="#fff" />
                <Text style={styles.subscribeButtonText}>
                  Subscribe Now
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.restoreButton}
          onPress={handleRestore}
          disabled={isRestoring}
        >
          {isRestoring ? (
            <ActivityIndicator size="small" color="#2563EB" />
          ) : (
            <Text style={styles.restoreButtonText}>Restore Purchases</Text>
          )}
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
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: {
    alignItems: 'center',
    marginTop: 20,
  },
  crownIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: '#fff',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 24,
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#D1FAE5',
    padding: 16,
    borderRadius: 12,
  },
  premiumBadgeText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#059669',
  },
  benefitsSection: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: '#111827',
    marginBottom: 8,
  },
  benefitCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  benefitIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitContent: {
    flex: 1,
    gap: 2,
  },
  benefitTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#111827',
  },
  benefitDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  checkIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pricingSection: {
    gap: 16,
  },
  pricingCard: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  pricingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pricingTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#111827',
  },
  pricingBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pricingBadgeText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: '#92400E',
  },
  pricingAmount: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  price: {
    fontSize: 36,
    fontWeight: '700' as const,
    color: '#2563EB',
  },
  pricePeriod: {
    fontSize: 16,
    color: '#6B7280',
    marginLeft: 4,
  },
  pricingDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  termsSection: {
    paddingHorizontal: 8,
  },
  termsText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 18,
  },
  footer: {
    padding: 20,
    paddingBottom: 32,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  subscribeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    padding: 16,
    borderRadius: 12,
  },
  subscribeButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  subscribeButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#fff',
  },
  restoreButton: {
    padding: 12,
    alignItems: 'center',
  },
  restoreButtonText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#2563EB',
  },
});
