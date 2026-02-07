import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';
import Purchases, { 
  PurchasesPackage,
  LOG_LEVEL
} from 'react-native-purchases';
import { useEffect, useState } from 'react';
import { CREDIT_PACKS, CreditPack } from './CreditsContext';

function getRCToken() {
  if (__DEV__) {
    return process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY || '';
  }
  return Platform.select({
    ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY || '',
    android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY || '',
    default: '',
  });
}

let isConfigured = false;

function configureRevenueCat() {
  if (Platform.OS === 'web' || isConfigured) {
    return;
  }
  
  const apiKey = getRCToken();
  if (!apiKey) {
    console.warn('RevenueCat API key not found. Skipping configuration.');
    return;
  }
  
  try {
    Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    Purchases.configure({ apiKey });
    isConfigured = true;
    console.log('RevenueCat configured successfully');
  } catch (error) {
    console.error('Failed to configure RevenueCat:', error);
  }
}

export const [RevenueCatProvider, useRevenueCat] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      configureRevenueCat();
    }
    setIsReady(true);
  }, []);

  const offeringsQuery = useQuery({
    queryKey: ['revenuecat', 'offerings'],
    queryFn: async () => {
      if (Platform.OS === 'web') {
        return null;
      }
      const offerings = await Purchases.getOfferings();
      console.log('RevenueCat offerings:', offerings);
      return offerings;
    },
    enabled: isReady && Platform.OS !== 'web',
  });

  const customerInfoQuery = useQuery({
    queryKey: ['revenuecat', 'customerInfo'],
    queryFn: async () => {
      if (Platform.OS === 'web') {
        return null;
      }
      const customerInfo = await Purchases.getCustomerInfo();
      console.log('RevenueCat customer info:', customerInfo);
      return customerInfo;
    },
    enabled: isReady && Platform.OS !== 'web',
  });

  const purchaseMutation = useMutation({
    mutationFn: async (pkg: PurchasesPackage) => {
      if (Platform.OS === 'web') {
        throw new Error('Purchases not available on web');
      }
      console.log('Purchasing package:', pkg.identifier);
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      return customerInfo;
    },
    onSuccess: (customerInfo) => {
      console.log('Purchase successful:', customerInfo);
      queryClient.invalidateQueries({ queryKey: ['revenuecat', 'customerInfo'] });
    },
    onError: (error: any) => {
      console.error('Purchase error:', error);
      if (error.code === 'PURCHASE_CANCELLED') {
        console.log('User cancelled the purchase');
      }
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async () => {
      if (Platform.OS === 'web') {
        throw new Error('Restore not available on web');
      }
      const customerInfo = await Purchases.restorePurchases();
      return customerInfo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['revenuecat', 'customerInfo'] });
    },
  });

  const isPremium = customerInfoQuery.data?.entitlements.active['premium'] !== undefined;

  const getCreditPackPackage = (packId: string): PurchasesPackage | null => {
    if (!offeringsQuery.data?.current) return null;
    const pkg = offeringsQuery.data.current.availablePackages.find(
      p => p.identifier === `$rc_${packId}` || p.identifier === packId
    );
    console.log('Looking for credit pack:', packId, 'Found:', pkg?.identifier);
    return pkg || null;
  };

  const purchaseCreditPackMutation = useMutation({
    mutationFn: async (pack: CreditPack) => {
      if (Platform.OS === 'web') {
        console.log('Simulating credit purchase on web for:', pack.id);
        return { credits: pack.credits + pack.bonus, pack };
      }

      const pkg = getCreditPackPackage(pack.id);
      if (!pkg) {
        console.log('Available packages:', offeringsQuery.data?.current?.availablePackages.map(p => p.identifier));
        throw new Error(`Credit pack ${pack.id} not found in offerings`);
      }

      console.log('Purchasing credit pack:', pack.id);
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      console.log('Credit pack purchased successfully');
      return { credits: pack.credits + pack.bonus, pack, customerInfo };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['revenuecat', 'customerInfo'] });
    },
    onError: (error: any) => {
      console.error('Credit pack purchase error:', error);
    },
  });

  return {
    offerings: offeringsQuery.data,
    customerInfo: customerInfoQuery.data,
    isPremium,
    isLoading: offeringsQuery.isLoading || customerInfoQuery.isLoading,
    purchase: purchaseMutation.mutateAsync,
    isPurchasing: purchaseMutation.isPending,
    restore: restoreMutation.mutateAsync,
    isRestoring: restoreMutation.isPending,
    purchaseCreditPack: purchaseCreditPackMutation.mutateAsync,
    isPurchasingCreditPack: purchaseCreditPackMutation.isPending,
    getCreditPackPackage,
    creditPacks: CREDIT_PACKS,
  };
});
