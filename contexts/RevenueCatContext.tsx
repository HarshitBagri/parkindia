import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';
import Purchases, { 
  PurchasesPackage,
  LOG_LEVEL
} from 'react-native-purchases';
import { useEffect, useState } from 'react';

function getRCToken() {
  if (__DEV__ || Platform.OS === 'web') {
    return process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY!;
  }
  return Platform.select({
    ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY!,
    android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY!,
    default: process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY!,
  });
}

Purchases.setLogLevel(LOG_LEVEL.DEBUG);
Purchases.configure({ apiKey: getRCToken() });

export const [RevenueCatProvider, useRevenueCat] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setIsReady(true);
  }, []);

  const offeringsQuery = useQuery({
    queryKey: ['revenuecat', 'offerings'],
    queryFn: async () => {
      const offerings = await Purchases.getOfferings();
      console.log('RevenueCat offerings:', offerings);
      return offerings;
    },
    enabled: isReady,
  });

  const customerInfoQuery = useQuery({
    queryKey: ['revenuecat', 'customerInfo'],
    queryFn: async () => {
      const customerInfo = await Purchases.getCustomerInfo();
      console.log('RevenueCat customer info:', customerInfo);
      return customerInfo;
    },
    enabled: isReady,
  });

  const purchaseMutation = useMutation({
    mutationFn: async (pkg: PurchasesPackage) => {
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
      const customerInfo = await Purchases.restorePurchases();
      return customerInfo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['revenuecat', 'customerInfo'] });
    },
  });

  const isPremium = customerInfoQuery.data?.entitlements.active['premium'] !== undefined;

  return {
    offerings: offeringsQuery.data,
    customerInfo: customerInfoQuery.data,
    isPremium,
    isLoading: offeringsQuery.isLoading || customerInfoQuery.isLoading,
    purchase: purchaseMutation.mutateAsync,
    isPurchasing: purchaseMutation.isPending,
    restore: restoreMutation.mutateAsync,
    isRestoring: restoreMutation.isPending,
  };
});
