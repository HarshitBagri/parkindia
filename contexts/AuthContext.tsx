import createContextHook from '@nkzw/create-context-hook';
import { useQueryClient } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { Alert } from 'react-native';
import { VehicleType } from '@/types/parking';
import { supabase } from '@/lib/supabase';
import { Session } from '@supabase/supabase-js';
import { Profile, Vehicle } from '@/types/supabase';
import * as AppleAuthentication from 'expo-apple-authentication';


export interface UserVehicle {
  id?: string;
  vehicleNumber: string;
  vehicleType: VehicleType;
  isDefault: boolean;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  vehicles: UserVehicle[];
}

const INDIAN_STATE_CODES = [
  'AN', 'AP', 'AR', 'AS', 'BR', 'CH', 'CG', 'DD', 'DL', 'GA', 'GJ', 'HP', 'HR',
  'JH', 'JK', 'KA', 'KL', 'LA', 'LD', 'MH', 'ML', 'MN', 'MP', 'MZ', 'NL', 'OD',
  'PB', 'PY', 'RJ', 'SK', 'TN', 'TS', 'TR', 'UK', 'UP', 'WB'
];

export function validateIndianVehicleNumber(number: string): { isValid: boolean; formatted: string; isBH?: boolean } {
  const cleaned = number.toUpperCase().replace(/[^A-Z0-9]/g, '');

  const bhMatch = cleaned.match(/^(\d{2})(BH)(\d{4})([A-Z]{2})$/);
  if (bhMatch) {
    const year = bhMatch[1];
    const uniqueNumber = bhMatch[3];
    const series = bhMatch[4];
    const formatted = `${year}-BH-${uniqueNumber}-${series}`;
    return { isValid: true, formatted, isBH: true };
  }

  if (cleaned.length < 8 || cleaned.length > 11) {
    return { isValid: false, formatted: number };
  }

  const stateCode = cleaned.substring(0, 2);
  if (!INDIAN_STATE_CODES.includes(stateCode)) {
    return { isValid: false, formatted: number };
  }

  let districtCode = '';
  let remaining = '';

  const alphaNumericDistrict = cleaned.substring(2, 4);
  if (/^\d[A-Z]$/.test(alphaNumericDistrict)) {
    districtCode = alphaNumericDistrict;
    remaining = cleaned.substring(4);
  } else if (/^\d{2}$/.test(alphaNumericDistrict)) {
    districtCode = alphaNumericDistrict;
    remaining = cleaned.substring(4);
  } else {
    const oneDigitDistrict = cleaned.substring(2, 3);
    if (/^\d$/.test(oneDigitDistrict)) {
      districtCode = oneDigitDistrict;
      remaining = cleaned.substring(3);
    } else {
      return { isValid: false, formatted: number };
    }
  }

  const seriesMatch = remaining.match(/^([A-Z]{1,3})(\d{1,4})$/);

  if (!seriesMatch) {
    return { isValid: false, formatted: number };
  }

  const series = seriesMatch[1];
  const uniqueNumber = seriesMatch[2];

  const formatted = `${stateCode}-${districtCode}-${series}-${uniqueNumber.padStart(4, '0')}`;

  return { isValid: true, formatted };
}

export function detectVehicleType(vehicleNumber: string): VehicleType {
  const cleaned = vehicleNumber.toUpperCase().replace(/[^A-Z0-9]/g, '');

  if (cleaned.length < 8) {
    return 'car';
  }

  const bhMatch = cleaned.match(/^(\d{2})(BH)(\d{4})([A-Z]{2})$/);
  if (bhMatch) {
    const series = bhMatch[4];
    const bhBikePatterns = ['AA', 'AB', 'EA', 'EB', 'EC', 'ED', 'SA', 'SB'];
    const bhAutoPatterns = ['AT', 'AU', 'RA', 'RB', 'TA', 'TB'];
    const bhVanPatterns = ['VA', 'VB', 'GA', 'GB'];

    if (bhBikePatterns.includes(series)) return 'bike';
    if (bhAutoPatterns.includes(series)) return 'auto';
    if (bhVanPatterns.includes(series)) return 'van';
    return 'car';
  }

  let remaining = '';
  const potentialDistrict = cleaned.substring(2, 4);

  if (/^\d[A-Z]$/.test(potentialDistrict)) {
    remaining = cleaned.substring(4);
  } else if (/^\d{2}$/.test(potentialDistrict)) {
    remaining = cleaned.substring(4);
  } else if (/^\d$/.test(cleaned.substring(2, 3))) {
    remaining = cleaned.substring(3);
  } else {
    return 'car';
  }

  const seriesMatch = remaining.match(/^([A-Z]{1,3})(\d{1,4})$/);

  if (!seriesMatch) {
    return 'car';
  }

  const series = seriesMatch[1];

  const carPatterns = [
    'A', 'AA', 'AB', 'AC', 'AD', 'AE', 'AF', 'AG', 'AH', 'AI', 'AJ', 'AK', 'AL', 'AM', 'AN', 'AO', 'AP', 'AQ', 'AR', 'AS',
    'B', 'BA', 'BB', 'BC', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BK', 'BL', 'BM', 'BN', 'BO', 'BP', 'BQ', 'BR', 'BS', 'BT', 'BU', 'BV', 'BW', 'BX', 'BY', 'BZ',
    'C', 'CA', 'CB', 'CC', 'CD', 'CE', 'CF', 'CG', 'CH', 'CI', 'CJ', 'CK', 'CL', 'CM', 'CN', 'CO', 'CP', 'CQ', 'CR', 'CS', 'CT', 'CU', 'CV', 'CW', 'CX', 'CY', 'CZ',
    'D', 'DA', 'DB', 'DC', 'DD', 'DE', 'DF', 'DG', 'DH', 'DI', 'DJ', 'DK', 'DL', 'DM', 'DN', 'DO', 'DP', 'DQ', 'DR', 'DS', 'DT', 'DU', 'DV', 'DW', 'DX', 'DY', 'DZ',
    'F', 'FA', 'FB', 'FC', 'FD', 'FE', 'FF', 'FG', 'FH', 'FI', 'FJ', 'FK', 'FL', 'FM', 'FN', 'FO', 'FP', 'FQ', 'FR', 'FS', 'FT', 'FU', 'FV', 'FW', 'FX', 'FY', 'FZ',
    'H', 'HA', 'HB', 'HC', 'HD', 'HE', 'HF', 'HG', 'HH', 'HI', 'HJ', 'HK', 'HL', 'HM', 'HN', 'HO', 'HP', 'HQ', 'HR', 'HS', 'HT', 'HU', 'HV', 'HW', 'HX', 'HY', 'HZ',
    'J', 'JA', 'JB', 'JC', 'JD', 'JE', 'JF', 'JG', 'JH', 'JI', 'JJ', 'JK', 'JL', 'JM', 'JN', 'JO', 'JP', 'JQ', 'JR', 'JS', 'JT', 'JU', 'JV', 'JW', 'JX', 'JY', 'JZ',
    'K', 'KA', 'KB', 'KC', 'KD', 'KE', 'KF', 'KG', 'KH', 'KI', 'KJ', 'KK', 'KL', 'KM', 'KN', 'KO', 'KP', 'KQ', 'KR', 'KS', 'KT', 'KU', 'KV', 'KW', 'KX', 'KY', 'KZ',
    'L', 'LA', 'LB', 'LC', 'LD', 'LE', 'LF', 'LG', 'LH', 'LI', 'LJ', 'LK', 'LL', 'LM', 'LN', 'LO', 'LP', 'LQ', 'LR', 'LS', 'LT', 'LU', 'LV', 'LW', 'LX', 'LY', 'LZ',
    'N', 'NA', 'NB', 'NC', 'ND', 'NE', 'NF', 'NG', 'NH', 'NI', 'NJ', 'NK', 'NL', 'NM', 'NN', 'NO', 'NP', 'NQ', 'NR', 'NS', 'NT', 'NU', 'NV', 'NW', 'NX', 'NY', 'NZ',
    'Q', 'QA', 'QB', 'QC', 'QD', 'QE', 'QF', 'QG', 'QH', 'QI', 'QJ', 'QK', 'QL', 'QM', 'QN', 'QO', 'QP', 'QQ', 'QR', 'QS', 'QT', 'QU', 'QV', 'QW', 'QX', 'QY', 'QZ',
    'U', 'UA', 'UB', 'UC', 'UD', 'UE', 'UF', 'UG', 'UH', 'UI', 'UJ', 'UK', 'UL', 'UM', 'UN', 'UO', 'UP', 'UQ', 'UR', 'US', 'UT', 'UU', 'UV', 'UW', 'UX', 'UY', 'UZ',
    'W', 'WA', 'WB', 'WC', 'WD', 'WE', 'WF', 'WG', 'WH', 'WI', 'WJ', 'WK', 'WL', 'WM', 'WN', 'WO', 'WP', 'WQ', 'WR', 'WS', 'WT', 'WU', 'WV', 'WW', 'WX', 'WY', 'WZ',
    'X', 'XA', 'XB', 'XC', 'XD', 'XE', 'XF', 'XG', 'XH', 'XI', 'XJ', 'XK', 'XL', 'XM', 'XN', 'XO', 'XP', 'XQ', 'XR', 'XS', 'XT', 'XU', 'XV', 'XW', 'XX', 'XY', 'XZ',
    'Y', 'YA', 'YB', 'YC', 'YD', 'YE', 'YF', 'YG', 'YH', 'YI', 'YJ', 'YK', 'YL', 'YM', 'YN', 'YO', 'YP', 'YQ', 'YR', 'YS', 'YT', 'YU', 'YV', 'YW', 'YX', 'YY', 'YZ',
    'Z', 'ZA', 'ZB', 'ZC', 'ZD', 'ZE', 'ZF', 'ZG', 'ZH', 'ZI', 'ZJ', 'ZK', 'ZL', 'ZM', 'ZN', 'ZO', 'ZP', 'ZQ', 'ZR', 'ZS', 'ZT', 'ZU', 'ZV', 'ZW', 'ZX', 'ZY', 'ZZ'
  ];

  const bikePatterns = [
    'E', 'EA', 'EB', 'EC', 'ED', 'EE', 'EF', 'EG', 'EH', 'EI', 'EJ', 'EK', 'EL', 'EM', 'EN', 'EO', 'EP', 'EQ', 'ER', 'ES', 'ET', 'EU', 'EV', 'EW', 'EX', 'EY', 'EZ',
    'S', 'SA', 'SB', 'SC', 'SD', 'SE', 'SF', 'SG', 'SH', 'SI', 'SJ', 'SK', 'SL', 'SM', 'SN', 'SO', 'SP', 'SQ', 'SR', 'SS', 'ST', 'SU', 'SV', 'SW', 'SX', 'SY', 'SZ',
    'M', 'MA', 'MB', 'MC', 'MD', 'ME', 'MF', 'MG', 'MH', 'MI', 'MJ', 'MK', 'ML', 'MM', 'MN', 'MO', 'MP', 'MQ', 'MR', 'MS', 'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ'
  ];

  const autoPatterns = ['AT', 'AU', 'AX', 'R', 'RA', 'RB', 'T', 'TA', 'TB'];
  const vanPatterns = ['V', 'VA', 'VB', 'G', 'GA', 'GB', 'GC', 'GD', 'P', 'PA', 'PB', 'PC', 'PD', 'PE', 'PF', 'PG', 'PH', 'PI', 'PJ', 'PK', 'PL', 'PM', 'PN', 'PO', 'PP', 'PQ', 'PR', 'PS', 'PT', 'PU', 'PV', 'PW', 'PX', 'PY', 'PZ'];

  if (carPatterns.includes(series)) {
    console.log('Detected as car - series:', series);
    return 'car';
  }

  if (bikePatterns.includes(series)) {
    console.log('Detected as bike - series:', series);
    return 'bike';
  }

  if (autoPatterns.includes(series)) {
    console.log('Detected as auto - series:', series);
    return 'auto';
  }

  if (vanPatterns.includes(series)) {
    console.log('Detected as van - series:', series);
    return 'van';
  }

  console.log('Default detection as car - series:', series);
  return 'car';
}

export const [AuthProvider, useAuth] = createContextHook(() => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('Initial session:', session?.user?.id);
      setSession(session);
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        setIsLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      console.log('Auth state changed:', _event, session?.user?.id);
      setSession(session);
      if (session?.user) {
        fetchUserProfile(session.user.id);
      } else {
        setUser(null);
        setIsAuthenticated(false);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (userId: string) => {
    try {
      console.log('Fetching user profile for:', userId);

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileError && profileError.code !== 'PGRST116') {
        console.error('Error fetching profile:', profileError);
      }

      const { data: vehicles, error: vehiclesError } = await supabase
        .from('vehicles')
        .select('*')
        .eq('user_id', userId);

      if (vehiclesError) {
        console.error('Error fetching vehicles:', vehiclesError);
      }

      console.log('Fetched vehicles from DB:', vehicles);

      if (profile) {
        const typedProfile = profile as Profile;
        const userVehicles: UserVehicle[] = ((vehicles || []) as Vehicle[]).map((v) => ({
          id: v.id,
          vehicleNumber: v.vehicle_number,
          vehicleType: v.vehicle_type as VehicleType,
          isDefault: v.is_default,
        }));

        setUser({
          id: userId,
          name: typedProfile.name,
          phone: typedProfile.phone,
          email: typedProfile.email || undefined,
          vehicles: userVehicles,
        });
        setIsAuthenticated(true);
      } else {
        // No profile yet - create basic user from session
        // This happens when user signs up with email but hasn't completed profile
        const { data: { session } } = await supabase.auth.getSession();
        const sessionEmail = session?.user?.email;

        setUser({
          id: userId,
          name: sessionEmail?.split('@')[0] || 'User',
          phone: '',
          email: sessionEmail,
          vehicles: [],
        });
        setIsAuthenticated(true);
      }
      setIsLoading(false);
    } catch (error) {
      console.error('Error in fetchUserProfile:', error);
      setIsLoading(false);
    }
  };

  const signUpWithEmail = async (email: string, password: string): Promise<{ error: string | null }> => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        console.error('Email sign up error:', error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error: any) {
      console.error('Email sign up exception:', error);
      return { error: error.message || 'Failed to sign up with email' };
    }
  };

  const signInWithEmail = async (email: string, password: string): Promise<{ error: string | null }> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('Email sign in error:', error);
        if (error.message.includes('Email not confirmed')) {
          return { error: 'Please check your email and click the confirmation link to verify your account before signing in.' };
        }
        return { error: error.message };
      }

      return { error: null };
    } catch (error: any) {
      console.error('Email sign in exception:', error);
      return { error: error.message || 'Failed to sign in with email' };
    }
  };

  const signUpWithPhone = async (phone: string): Promise<{ error: string | null }> => {
    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: `+91${phone}`,
      });

      if (error) {
        console.error('Sign up error:', error);
        return { error: error.message };
      }

      return { error: null };
    } catch (error: any) {
      console.error('Sign up exception:', error);
      return { error: error.message || 'Failed to send OTP' };
    }
  };

  const verifyOtp = async (phone: string, otp: string): Promise<{ error: string | null; isNewUser?: boolean }> => {
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone: `+91${phone}`,
        token: otp,
        type: 'sms',
      });

      if (error) {
        console.error('OTP verification error:', error);
        return { error: error.message };
      }

      if (data.user) {
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', data.user.id)
          .single();

        return { error: null, isNewUser: !existingProfile };
      }

      return { error: null, isNewUser: true };
    } catch (error: any) {
      console.error('OTP verification exception:', error);
      return { error: error.message || 'Failed to verify OTP' };
    }
  };

  const createProfile = async (name: string, phone: string, email?: string): Promise<{ error: string | null }> => {
    if (!session?.user) {
      return { error: 'Not authenticated' };
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: session.user.id,
          name,
          phone,
          email: email || null,
        });

      if (error) {
        console.error('Create profile error:', error);
        return { error: error.message };
      }

      await fetchUserProfile(session.user.id);
      return { error: null };
    } catch (error: any) {
      console.error('Create profile exception:', error);
      return { error: error.message || 'Failed to create profile' };
    }
  };

  const login = (name: string, phone: string, email?: string) => {
    const newUser: User = {
      id: session?.user?.id || `user_${Date.now()}`,
      name,
      phone,
      email,
      vehicles: [],
    };
    setUser(newUser);
    setIsAuthenticated(true);

    if (session?.user) {
      createProfile(name, phone, email);
    }

    return newUser;
  };

  const insertVehicleToSupabase = async (vehicleNumber: string, vehicleType: VehicleType): Promise<{ success: boolean; id?: string; error?: string }> => {
    if (!session?.user?.id || !user) {
      return { success: false, error: 'Not logged in' };
    }

    try {
      console.log('Adding vehicle to Supabase for user:', session.user.id);
      const { data, error } = await supabase
        .from('vehicles')
        .insert({
          user_id: session.user.id,
          vehicle_number: vehicleNumber,
          vehicle_type: vehicleType,
          is_default: user.vehicles.length === 0,
        })
        .select()
        .single();

      if (error) {
        console.error('Error adding vehicle to Supabase:', error);
        return { success: false, error: error.message };
      }

      if (data) {
        console.log('Vehicle added successfully:', (data as Vehicle).id);
        return { success: true, id: (data as Vehicle).id };
      }

      return { success: false, error: 'Unknown error' };
    } catch (error: any) {
      console.error('Exception adding vehicle:', error);
      return { success: false, error: error?.message || 'Unknown error' };
    }
  };

  const addVehicleToLocalState = (vehicleNumber: string, vehicleType: VehicleType, vehicleId?: string) => {
    if (!user) return;

    const newVehicle: UserVehicle = {
      id: vehicleId,
      vehicleNumber,
      vehicleType,
      isDefault: user.vehicles.length === 0,
    };

    const updatedUser = {
      ...user,
      vehicles: [...user.vehicles, newVehicle],
    };

    setUser(updatedUser);
    Alert.alert('Success', 'Vehicle added successfully!');
  };

  const addVehicle = async (vehicleNumber: string, vehicleType: VehicleType) => {
    if (!user) {
      Alert.alert('Error', 'Please log in first to add a vehicle.');
      return;
    }

    if (!session?.user) {
      // No session, just add locally
      addVehicleToLocalState(vehicleNumber, vehicleType);
      return;
    }

    // Check if vehicle already exists for another user
    try {
      const { data: existingVehicles, error: checkError } = await supabase
        .from('vehicles')
        .select('id, user_id, vehicle_number, vehicle_type, is_default')
        .eq('vehicle_number', vehicleNumber);

      if (checkError) {
        console.error('Error checking existing vehicle:', checkError);
      }

      // Check if this user already has the vehicle in DB
      const currentUserVehicle = existingVehicles?.find(
        (v) => v.user_id === session.user.id
      );

      if (currentUserVehicle) {
        // Vehicle already exists for this user in DB - just sync it locally
        const alreadyLocal = user.vehicles.some(
          (v) => v.vehicleNumber === vehicleNumber
        );
        if (alreadyLocal) {
          Alert.alert('Already Added', 'This vehicle is already in your account.');
          return;
        }
        // Re-sync: fetch from DB to ensure proper sync
        if (session?.user?.id) {
          await fetchUserProfile(session.user.id);
        }
        Alert.alert('Success', 'Vehicle added successfully!');
        return;
      }

      // Check if vehicle exists for a different user
      const otherUserHasVehicle = existingVehicles?.some(
        (v) => v.user_id !== session.user.id
      );

      if (otherUserHasVehicle) {
        // Show confirmation popup
        Alert.alert(
          'Vehicle Already Registered',
          'This vehicle number is already registered by another user. Would you still like to add it to your account?',
          [
            {
              text: 'Cancel',
              style: 'cancel',
            },
            {
              text: 'Yes, Add It',
              onPress: async () => {
                const result = await insertVehicleToSupabase(vehicleNumber, vehicleType);
                if (result.success) {
                  addVehicleToLocalState(vehicleNumber, vehicleType, result.id);
                  if (session?.user?.id) {
                    await fetchUserProfile(session.user.id);
                  }
                } else {
                  Alert.alert('Error Adding Vehicle', `Failed to save vehicle: ${result.error}`);
                }
              },
            },
          ]
        );
        return;
      }
    } catch (error) {
      console.error('Error checking existing vehicle:', error);
    }

    // No conflict, proceed with adding
    const result = await insertVehicleToSupabase(vehicleNumber, vehicleType);
    if (result.success) {
      addVehicleToLocalState(vehicleNumber, vehicleType, result.id);
      if (session?.user?.id) {
        await fetchUserProfile(session.user.id);
      }
    } else {
      Alert.alert('Error Adding Vehicle', `Failed to save vehicle: ${result.error}\n\nPlease try again or contact support.`);
    }
  };

  const removeVehicle = async (vehicleNumber: string) => {
    if (!user) return;

    if (session?.user) {
      try {
        const { error } = await supabase
          .from('vehicles')
          .delete()
          .eq('user_id', session.user.id)
          .eq('vehicle_number', vehicleNumber);

        if (error) {
          console.error('Error removing vehicle from Supabase:', error);
        }
      } catch (error) {
        console.error('Exception removing vehicle:', error);
      }
    }

    const updatedVehicles = user.vehicles.filter(v => v.vehicleNumber !== vehicleNumber);

    if (updatedVehicles.length > 0 && !updatedVehicles.some(v => v.isDefault)) {
      updatedVehicles[0].isDefault = true;

      if (session?.user && updatedVehicles[0].id) {
        await supabase
          .from('vehicles')
          .update({ is_default: true })
          .eq('id', updatedVehicles[0].id);
      }
    }

    const updatedUser = {
      ...user,
      vehicles: updatedVehicles,
    };

    setUser(updatedUser);
  };

  const setDefaultVehicle = async (vehicleNumber: string) => {
    if (!user) return;

    if (session?.user) {
      try {
        await supabase
          .from('vehicles')
          .update({ is_default: false })
          .eq('user_id', session.user.id);

        await supabase
          .from('vehicles')
          .update({ is_default: true })
          .eq('user_id', session.user.id)
          .eq('vehicle_number', vehicleNumber);
      } catch (error) {
        console.error('Error setting default vehicle:', error);
      }
    }

    const updatedVehicles = user.vehicles.map(v => ({
      ...v,
      isDefault: v.vehicleNumber === vehicleNumber,
    }));

    const updatedUser = {
      ...user,
      vehicles: updatedVehicles,
    };

    setUser(updatedUser);
  };

  const signInWithApple = async (): Promise<{ error: string | null; isNewUser?: boolean }> => {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      console.log('Apple credential received:', credential.user);

      if (!credential.identityToken) {
        return { error: 'No identity token received from Apple' };
      }

      const name = credential.fullName
        ? `${credential.fullName.givenName || ''} ${credential.fullName.familyName || ''}`.trim()
        : '';

      const { data, error: signInError } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: credential.identityToken,
      });

      if (signInError) {
        console.error('Supabase Apple sign in error:', signInError);
        return { error: signInError.message };
      }

      if (!data.user) {
        return { error: 'No user returned from sign in' };
      }

      console.log('Supabase user created/signed in:', data.user.id);

      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', data.user.id)
        .single();

      const isNewUser = !existingProfile;

      if (isNewUser) {
        console.log('New Apple user, creating profile');
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: data.user.id,
            name: name || 'Apple User',
            phone: '',
            email: credential.email || data.user.email || null,
          });

        if (insertError) {
          console.error('Error creating profile:', insertError);
          return { error: 'Failed to create user profile' };
        }
      }

      return { error: null, isNewUser };
    } catch (error: any) {
      if (error.code === 'ERR_REQUEST_CANCELED') {
        return { error: null };
      }
      console.error('Apple sign in exception:', error);
      return { error: error.message || 'Failed to sign in with Apple' };
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
    setUser(null);
    setSession(null);
    setIsAuthenticated(false);
    queryClient.clear();
  };

  const getDefaultVehicle = () => {
    return user?.vehicles.find(v => v.isDefault) || user?.vehicles[0] || null;
  };

  return {
    user,
    session,
    isAuthenticated,
    isLoading,
    login,
    logout,
    addVehicle,
    removeVehicle,
    setDefaultVehicle,
    getDefaultVehicle,
    signUpWithPhone,
    signUpWithEmail,
    signInWithEmail,
    verifyOtp,
    createProfile,
    signInWithApple,
  };
});
