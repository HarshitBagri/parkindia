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
import { ArrowLeft, Coins, Sparkles, Check } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useRevenueCat } from '@/contexts/RevenueCatContext';
import { useCredits, CREDIT_PACKS, CreditPack } from '@/contexts/CreditsContext';
import { useState } from 'react';

export default function BuyCreditsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { purchaseCreditPack, isPurchasingCreditPack } = useRevenueCat();
  const { credits, addCredits } = useCredits();
  const [selectedPack, setSelectedPack] = useState<string | null>(null);

  const handlePurchase = async (pack: CreditPack) => {
    setSelectedPack(pack.id);
    try {
      const result = await purchaseCreditPack(pack);
      await addCredits(result.credits);
      
      Alert.alert(
        'Credits Added! 🎉',
        `${result.credits} credits have been added to your account.`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error: any) {
      const errorMessage = error?.message || (typeof error === 'object' ? JSON.stringify(error) : String(error));
      if (error?.code !== 'PURCHASE_CANCELLED' && !errorMessage?.includes('cancelled')) {
        Alert.alert('Purchase Failed', errorMessage || 'Please try again');
      }
    } finally {
      setSelectedPack(null);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Buy Credits</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.balanceCard, { backgroundColor: '#1E3A5F' }]}>
          <View style={styles.balanceHeader}>
            <Coins size={28} color="#FFD700" />
            <Text style={styles.balanceLabel}>Current Balance</Text>
          </View>
          <Text style={styles.balanceValue}>{credits.toLocaleString()}</Text>
          <Text style={styles.balanceSubtext}>credits</Text>
        </View>

        <View style={styles.infoCard}>
          <Sparkles size={20} color="#F59E0B" />
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            1 credit = ₹1 • Use credits for any parking duration
          </Text>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Choose a Pack</Text>

        <View style={styles.packsContainer}>
          {CREDIT_PACKS.map((pack) => {
            const isSelected = selectedPack === pack.id;
            const isPurchasing = isPurchasingCreditPack && isSelected;
            const totalCredits = pack.credits + pack.bonus;
            const pricePerCredit = (pack.price / totalCredits).toFixed(2);

            return (
              <TouchableOpacity
                key={pack.id}
                style={[
                  styles.packCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  pack.popular && styles.packCardPopular,
                ]}
                onPress={() => handlePurchase(pack)}
                disabled={isPurchasingCreditPack}
              >
                {pack.popular && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>BEST VALUE</Text>
                  </View>
                )}

                <View style={styles.packHeader}>
                  <Text style={[styles.packName, { color: colors.text }]}>{pack.name}</Text>
                  <Text style={[styles.packCredits, { color: colors.primary }]}>
                    {totalCredits.toLocaleString()} credits
                  </Text>
                </View>

                {pack.bonus > 0 && (
                  <View style={styles.bonusBadge}>
                    <Sparkles size={14} color="#F59E0B" />
                    <Text style={styles.bonusText}>+{pack.bonus} bonus credits</Text>
                  </View>
                )}

                <View style={styles.packFooter}>
                  <View>
                    <Text style={[styles.packPrice, { color: colors.text }]}>₹{pack.price}</Text>
                    <Text style={[styles.pricePerCredit, { color: colors.textTertiary }]}>
                      ₹{pricePerCredit}/credit
                    </Text>
                  </View>

                  <View style={[styles.buyButton, isPurchasing && styles.buyButtonDisabled]}>
                    {isPurchasing ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.buyButtonText}>Buy</Text>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.featuresCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.featuresTitle, { color: colors.text }]}>Why Credits?</Text>
          
          {[
            'Pay for any parking duration (1-24 hours)',
            'Works for all vehicle types',
            'No expiry - use anytime',
            'Bonus credits on larger packs',
          ].map((feature, index) => (
            <View key={index} style={styles.featureRow}>
              <Check size={18} color="#10B981" />
              <Text style={[styles.featureText, { color: colors.textSecondary }]}>{feature}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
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
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 20,
  },
  balanceCard: {
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  balanceLabel: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500' as const,
  },
  balanceValue: {
    fontSize: 48,
    fontWeight: '700' as const,
    color: '#fff',
  },
  balanceSubtext: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.6)',
    marginTop: -4,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF3C7',
    padding: 14,
    borderRadius: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500' as const,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    marginTop: 8,
  },
  packsContainer: {
    gap: 16,
  },
  packCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    position: 'relative',
  },
  packCardPopular: {
    borderColor: '#F59E0B',
    borderWidth: 2,
  },
  popularBadge: {
    position: 'absolute',
    top: -12,
    right: 16,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  popularText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: '#fff',
  },
  packHeader: {
    marginBottom: 12,
  },
  packName: {
    fontSize: 18,
    fontWeight: '600' as const,
    marginBottom: 4,
  },
  packCredits: {
    fontSize: 24,
    fontWeight: '700' as const,
  },
  bonusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  bonusText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: '#B45309',
  },
  packFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  packPrice: {
    fontSize: 28,
    fontWeight: '700' as const,
  },
  pricePerCredit: {
    fontSize: 13,
    marginTop: 2,
  },
  buyButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 90,
    alignItems: 'center',
  },
  buyButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  buyButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#fff',
  },
  featuresCard: {
    borderRadius: 16,
    padding: 20,
    gap: 14,
    marginTop: 8,
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    marginBottom: 4,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 15,
    flex: 1,
  },
});
