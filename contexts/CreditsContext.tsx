import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/lib/supabase';
import { useAuth } from './AuthContext';

const CREDITS_STORAGE_KEY = 'parkease_credits';

export interface CreditPack {
  id: string;
  name: string;
  credits: number;
  price: number;
  bonus: number;
  popular?: boolean;
}

export const CREDIT_PACKS: CreditPack[] = [
  { id: 'credits_100', name: 'Starter Pack', credits: 100, price: 99, bonus: 0 },
  { id: 'credits_500', name: 'Value Pack', credits: 500, price: 449, bonus: 50, popular: true },
  { id: 'credits_1000', name: 'Super Pack', credits: 1000, price: 849, bonus: 150 },
];

export const [CreditsProvider, useCredits] = createContextHook(() => {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const [isInitialized, setIsInitialized] = useState(false);

  const creditsQuery = useQuery({
    queryKey: ['credits', session?.user?.id],
    queryFn: async () => {
      if (!session?.user?.id) {
        const stored = await AsyncStorage.getItem(CREDITS_STORAGE_KEY);
        console.log('No session, using local credits:', stored);
        return stored ? parseInt(stored, 10) : 0;
      }

      console.log('Fetching credits from Supabase for user:', session.user.id);
      const { data, error } = await supabase
        .from('user_credits')
        .select('balance')
        .eq('user_id', session.user.id)
        .single();

      if (error) {
        // Table doesn't exist yet - fall back to local storage
        if (error.code === 'PGRST205' || error.message?.includes('schema cache')) {
          console.warn('user_credits table not found in Supabase. Using local storage.');
          const stored = await AsyncStorage.getItem(CREDITS_STORAGE_KEY);
          return stored ? parseInt(stored, 10) : 0;
        }

        console.error('Error fetching credits:', error?.message || 'Unknown error');

        if (error.code === 'PGRST116') {
          console.log('No credits record found, creating one');
          const { data: newData, error: insertError } = await supabase
            .from('user_credits')
            .insert({ user_id: session.user.id, balance: 0 } as any)
            .select('balance')
            .single();

          if (insertError) {
            console.error('Error creating credits record:', insertError?.message);
            const stored = await AsyncStorage.getItem(CREDITS_STORAGE_KEY);
            return stored ? parseInt(stored, 10) : 0;
          }
          return (newData as any)?.balance ?? 0;
        }
        const stored = await AsyncStorage.getItem(CREDITS_STORAGE_KEY);
        return stored ? parseInt(stored, 10) : 0;
      }

      console.log('User credits balance:', (data as any)?.balance);
      return (data as any)?.balance ?? 0;
    },
    enabled: isInitialized,
  });

  useEffect(() => {
    setIsInitialized(true);
  }, []);

  const addCreditsMutation = useMutation({
    mutationFn: async (amount: number) => {
      const currentBalance = creditsQuery.data || 0;
      const newBalance = currentBalance + amount;

      if (!session?.user?.id) {
        await AsyncStorage.setItem(CREDITS_STORAGE_KEY, newBalance.toString());
        console.log('Credits saved locally:', newBalance);
        return newBalance;
      }

      console.log('Adding credits to Supabase:', amount);
      const { data, error } = await supabase
        .from('user_credits')
        .upsert({
          user_id: session.user.id,
          balance: newBalance,
          updated_at: new Date().toISOString(),
        } as any)
        .select('balance')
        .single();

      if (error) {
        console.error('Error adding credits:', error?.message);
        // Fall back to local storage if table doesn't exist
        if (error.code === 'PGRST205' || error.message?.includes('schema cache')) {
          await AsyncStorage.setItem(CREDITS_STORAGE_KEY, newBalance.toString());
          return newBalance;
        }
        throw new Error(error?.message || 'Failed to add credits');
      }

      console.log('New credits balance:', (data as any)?.balance);
      return (data as any)?.balance ?? newBalance;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credits', session?.user?.id] });
    },
  });

  const deductCreditsMutation = useMutation({
    mutationFn: async (amount: number) => {
      const currentBalance = creditsQuery.data || 0;

      if (currentBalance < amount) {
        throw new Error('Insufficient credits');
      }

      const newBalance = currentBalance - amount;

      if (!session?.user?.id) {
        await AsyncStorage.setItem(CREDITS_STORAGE_KEY, newBalance.toString());
        console.log('Credits deducted locally:', newBalance);
        return newBalance;
      }

      console.log('Deducting credits from Supabase:', amount);
      const { data, error } = await (supabase
        .from('user_credits') as any)
        .update({
          balance: newBalance,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', session.user.id)
        .select('balance')
        .single();

      if (error) {
        console.error('Error deducting credits:', error?.message);
        // Fall back to local storage if table doesn't exist
        if (error.code === 'PGRST205' || error.message?.includes('schema cache')) {
          await AsyncStorage.setItem(CREDITS_STORAGE_KEY, newBalance.toString());
          return newBalance;
        }
        throw error;
      }

      console.log('Credits deducted, new balance:', (data as any)?.balance);
      return (data as any)?.balance ?? newBalance;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credits', session?.user?.id] });
    },
  });

  const addCredits = async (amount: number) => {
    return addCreditsMutation.mutateAsync(amount);
  };

  const deductCredits = async (amount: number) => {
    return deductCreditsMutation.mutateAsync(amount);
  };

  const hasEnoughCredits = (amount: number) => {
    return (creditsQuery.data || 0) >= amount;
  };

  return {
    credits: creditsQuery.data || 0,
    isLoading: creditsQuery.isLoading,
    addCredits,
    deductCredits,
    hasEnoughCredits,
    isAddingCredits: addCreditsMutation.isPending,
    isDeductingCredits: deductCreditsMutation.isPending,
  };
});
