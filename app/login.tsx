import { StyleSheet, Text, View, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { User, Phone, Mail, ArrowLeft, ChevronRight, Shield, Lock } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import * as AppleAuthentication from 'expo-apple-authentication';

type AuthStep = 'method' | 'phone' | 'email-signin' | 'email-signup' | 'otp' | 'profile';

export default function LoginScreen() {
  const router = useRouter();
  const { signUpWithPhone, signUpWithEmail, signInWithEmail, verifyOtp, login, signInWithApple } = useAuth();
  const [step, setStep] = useState<AuthStep>('method');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAppleAvailable, setIsAppleAvailable] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; email?: string; password?: string; confirmPassword?: string; otp?: string; name?: string }>({});
  
  const otpInputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (Platform.OS === 'ios') {
      AppleAuthentication.isAvailableAsync().then(setIsAppleAvailable);
    } else {
      setIsAppleAvailable(true);
    }
  }, []);

  const validatePhone = (phoneNumber: string) => {
    const cleaned = phoneNumber.replace(/\D/g, '');
    return cleaned.length === 10;
  };

  const validateEmail = (emailAddress: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(emailAddress);
  };

  const validatePassword = (pwd: string) => {
    return pwd.length >= 6;
  };

  const handleEmailSignIn = async () => {
    if (!validateEmail(email)) {
      setErrors({ email: 'Enter a valid email address' });
      return;
    }

    if (!validatePassword(password)) {
      setErrors({ password: 'Password must be at least 6 characters' });
      return;
    }

    setIsLoading(true);
    setErrors({});

    const { error } = await signInWithEmail(email, password);
    
    setIsLoading(false);
    
    if (error) {
      setErrors({ email: error });
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleEmailSignUp = async () => {
    if (!validateEmail(email)) {
      setErrors({ email: 'Enter a valid email address' });
      return;
    }

    if (!validatePassword(password)) {
      setErrors({ password: 'Password must be at least 6 characters' });
      return;
    }

    if (password !== confirmPassword) {
      setErrors({ confirmPassword: 'Passwords do not match' });
      return;
    }

    setIsLoading(true);
    setErrors({});

    const { error } = await signUpWithEmail(email, password);
    
    setIsLoading(false);
    
    if (error) {
      setErrors({ email: error });
    } else {
      setStep('profile');
    }
  };

  const handleSendOtp = async () => {
    if (!validatePhone(phone)) {
      setErrors({ phone: 'Enter a valid 10-digit phone number' });
      return;
    }

    setIsLoading(true);
    setErrors({});

    const { error } = await signUpWithPhone(phone);
    
    setIsLoading(false);
    
    if (error) {
      setErrors({ phone: error });
    } else {
      setStep('otp');
    }
  };

  const handleOtpChange = (value: string, index: number) => {
    if (value.length > 1) {
      value = value[value.length - 1];
    }
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    
    if (errors.otp) {
      setErrors({ ...errors, otp: undefined });
    }

    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async () => {
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      setErrors({ otp: 'Please enter the complete 6-digit OTP' });
      return;
    }

    setIsLoading(true);
    setErrors({});

    const { error, isNewUser } = await verifyOtp(phone, otpString);
    
    setIsLoading(false);
    
    if (error) {
      setErrors({ otp: error });
    } else if (isNewUser) {
      setStep('profile');
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleCompleteProfile = () => {
    if (!name.trim()) {
      setErrors({ name: 'Name is required' });
      return;
    }

    console.log('Profile completed:', { name, phone, email });
    login(name.trim(), phone || '', email.trim() || undefined);
    router.replace('/register-vehicle');
  };

  const formatPhoneInput = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);
    if (errors.phone) {
      setErrors({ ...errors, phone: undefined });
    }
  };

  const handleAppleSignIn = async () => {
    const { error, isNewUser } = await signInWithApple();

    if (error) {
      setErrors({ phone: error });
    } else if (isNewUser) {
      router.replace('/register-vehicle');
    } else {
      router.replace('/(tabs)');
    }
  };

  const renderMethodStep = () => (
    <>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Welcome to ParkEasy!</Text>
        <Text style={styles.subtitle}>
          Choose your preferred sign-in method
        </Text>
      </View>

      <View style={styles.methodContainer}>
        <TouchableOpacity
          style={styles.methodButton}
          onPress={() => setStep('email-signin')}
          activeOpacity={0.7}
        >
          <View style={styles.methodIconContainer}>
            <Mail size={24} color="#1E3A5F" />
          </View>
          <View style={styles.methodContent}>
            <Text style={styles.methodTitle}>Email</Text>
            <Text style={styles.methodDescription}>Sign in with email and password</Text>
          </View>
          <ChevronRight size={20} color="#94A3B8" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.methodButton}
          onPress={() => setStep('phone')}
          activeOpacity={0.7}
        >
          <View style={styles.methodIconContainer}>
            <Phone size={24} color="#1E3A5F" />
          </View>
          <View style={styles.methodContent}>
            <Text style={styles.methodTitle}>Phone</Text>
            <Text style={styles.methodDescription}>Verify with OTP on your mobile</Text>
          </View>
          <ChevronRight size={20} color="#94A3B8" />
        </TouchableOpacity>
      </View>

      {isAppleAvailable && (
        <>
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          {Platform.OS === 'ios' ? (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={12}
              style={styles.appleButton}
              onPress={handleAppleSignIn}
            />
          ) : (
            <TouchableOpacity
              style={styles.customAppleButton}
              onPress={handleAppleSignIn}
              activeOpacity={0.8}
            >
              <Svg width={18} height={22} viewBox="0 0 17 20" fill="none">
                <Path
                  d="M8.31 4.3c.86 0 1.94-.58 2.58-1.35.57-.69 1-1.66 1-2.63 0-.13-.01-.26-.03-.37-.95.04-2.1.64-2.78 1.44-.54.62-1.07 1.58-1.07 2.57 0 .14.02.29.04.34.06.01.17.03.26.03v-.03zm-2.34 1.18c-1.33 0-2.7.8-3.57 1.87C1.36 8.66.83 10.5.83 12.55c0 2.91 1.77 6.92 4.05 6.92.6 0 1.38-.22 2.2-.56.82-.34 1.58-.56 2.29-.56.73 0 1.41.2 2.16.5.83.33 1.55.5 2.16.5 2.68 0 4.48-4.05 4.48-4.12 0-.05-.04-.1-.1-.13-1.34-.66-2.38-2.05-2.38-3.9 0-1.61.88-3.04 2.23-3.77.07-.04.1-.1.1-.14 0-.05-.02-.1-.06-.14-.9-1.08-2.2-1.68-3.44-1.68-.9 0-1.64.24-2.29.52-.62.26-1.16.48-1.76.48-.65 0-1.28-.23-1.97-.52-.7-.3-1.47-.56-2.54-.56z"
                  fill="#fff"
                />
              </Svg>
              <Text style={styles.customAppleButtonText}>Sign in with Apple</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </>
  );

  const renderEmailSignInStep = () => (
    <>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Sign In</Text>
        <Text style={styles.subtitle}>
          Enter your email and password to continue
        </Text>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Email</Text>
          <View style={[styles.inputContainer, errors.email && styles.inputError]}>
            <Mail size={20} color="#6B7280" />
            <TextInput
              style={styles.input}
              placeholder="your@email.com"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors({ ...errors, email: undefined });
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!isLoading}
            />
          </View>
          {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Password</Text>
          <View style={[styles.inputContainer, errors.password && styles.inputError]}>
            <Lock size={20} color="#6B7280" />
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#9CA3AF"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors({ ...errors, password: undefined });
              }}
              secureTextEntry
              editable={!isLoading}
            />
          </View>
          {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
        </View>
      </View>

      <TouchableOpacity
        style={styles.linkButton}
        onPress={() => {
          setStep('email-signup');
          setErrors({});
        }}
      >
        <Text style={styles.linkText}>Don&apos;t have an account? Sign up</Text>
      </TouchableOpacity>
    </>
  );

  const renderEmailSignUpStep = () => (
    <>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>
          Sign up with your email to get started
        </Text>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Email</Text>
          <View style={[styles.inputContainer, errors.email && styles.inputError]}>
            <Mail size={20} color="#6B7280" />
            <TextInput
              style={styles.input}
              placeholder="your@email.com"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors({ ...errors, email: undefined });
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!isLoading}
            />
          </View>
          {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Password</Text>
          <View style={[styles.inputContainer, errors.password && styles.inputError]}>
            <Lock size={20} color="#6B7280" />
            <TextInput
              style={styles.input}
              placeholder="At least 6 characters"
              placeholderTextColor="#9CA3AF"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors({ ...errors, password: undefined });
              }}
              secureTextEntry
              editable={!isLoading}
            />
          </View>
          {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Confirm Password</Text>
          <View style={[styles.inputContainer, errors.confirmPassword && styles.inputError]}>
            <Lock size={20} color="#6B7280" />
            <TextInput
              style={styles.input}
              placeholder="Re-enter your password"
              placeholderTextColor="#9CA3AF"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: undefined });
              }}
              secureTextEntry
              editable={!isLoading}
            />
          </View>
          {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}
        </View>
      </View>

      <TouchableOpacity
        style={styles.linkButton}
        onPress={() => {
          setStep('email-signin');
          setErrors({});
        }}
      >
        <Text style={styles.linkText}>Already have an account? Sign in</Text>
      </TouchableOpacity>
    </>
  );

  const renderPhoneStep = () => (
    <>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Phone Sign In</Text>
        <Text style={styles.subtitle}>
          Enter your phone number to receive an OTP
        </Text>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Phone Number</Text>
          <View style={[styles.inputContainer, errors.phone && styles.inputError]}>
            <Phone size={20} color="#6B7280" />
            <Text style={styles.countryCode}>+91</Text>
            <TextInput
              style={styles.input}
              placeholder="10-digit mobile number"
              placeholderTextColor="#9CA3AF"
              value={phone}
              onChangeText={formatPhoneInput}
              keyboardType="phone-pad"
              maxLength={10}
              editable={!isLoading}
            />
          </View>
          {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Secure Authentication</Text>
        <Text style={styles.infoText}>
          We will send you a 6-digit OTP to verify your phone number. Your data is secured with Supabase.
        </Text>
      </View>
    </>
  );

  const renderOtpStep = () => (
    <>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Verify OTP</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code sent to +91 {phone}
        </Text>
      </View>

      <View style={styles.otpContainer}>
        {otp.map((digit, index) => (
          <TextInput
            key={index}
            ref={(ref) => { otpInputRefs.current[index] = ref; }}
            style={[styles.otpInput, errors.otp && styles.otpInputError]}
            value={digit}
            onChangeText={(value) => handleOtpChange(value, index)}
            onKeyPress={({ nativeEvent }) => handleOtpKeyPress(nativeEvent.key, index)}
            keyboardType="number-pad"
            maxLength={1}
            editable={!isLoading}
          />
        ))}
      </View>
      {errors.otp && <Text style={styles.otpErrorText}>{errors.otp}</Text>}

      <TouchableOpacity 
        style={styles.resendButton}
        onPress={handleSendOtp}
        disabled={isLoading}
      >
        <Text style={styles.resendText}>Did not receive code? Resend OTP</Text>
      </TouchableOpacity>

      <View style={styles.infoCard}>
        <Shield size={20} color="#1E40AF" />
        <View style={styles.infoCardContent}>
          <Text style={styles.infoTitle}>Secure Verification</Text>
          <Text style={styles.infoText}>
            This OTP is valid for 5 minutes. Do not share it with anyone.
          </Text>
        </View>
      </View>
    </>
  );

  const renderProfileStep = () => (
    <>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Complete Profile</Text>
        <Text style={styles.subtitle}>
          Tell us a bit about yourself to personalize your experience
        </Text>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Full Name</Text>
          <View style={[styles.inputContainer, errors.name && styles.inputError]}>
            <User size={20} color="#6B7280" />
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              placeholderTextColor="#9CA3AF"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) setErrors({ ...errors, name: undefined });
              }}
              autoCapitalize="words"
              editable={!isLoading}
            />
          </View>
          {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
        </View>

        {!email && (
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email (Optional)</Text>
            <View style={styles.inputContainer}>
              <Mail size={20} color="#6B7280" />
              <TextInput
                style={styles.input}
                placeholder="your@email.com"
                placeholderTextColor="#9CA3AF"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isLoading}
              />
            </View>
          </View>
        )}
      </View>

      {phone && (
        <View style={styles.verifiedBadge}>
          <Shield size={16} color="#059669" />
          <Text style={styles.verifiedText}>Phone verified: +91 {phone}</Text>
        </View>
      )}
    </>
  );

  const getButtonText = () => {
    if (isLoading) return '';
    switch (step) {
      case 'method': return null;
      case 'email-signin': return 'Sign In';
      case 'email-signup': return 'Create Account';
      case 'phone': return 'Send OTP';
      case 'otp': return 'Verify';
      case 'profile': return 'Continue';
    }
  };

  const handleButtonPress = () => {
    switch (step) {
      case 'email-signin': return handleEmailSignIn();
      case 'email-signup': return handleEmailSignUp();
      case 'phone': return handleSendOtp();
      case 'otp': return handleVerifyOtp();
      case 'profile': return handleCompleteProfile();
    }
  };

  const isButtonDisabled = () => {
    if (isLoading) return true;
    switch (step) {
      case 'method': return false;
      case 'email-signin': return !email.trim() || !password.trim();
      case 'email-signup': return !email.trim() || !password.trim() || !confirmPassword.trim();
      case 'phone': return !phone.trim();
      case 'otp': return otp.join('').length !== 6;
      case 'profile': return !name.trim();
    }
  };

  return (
    <View style={styles.container}>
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
            onPress={() => {
              if (step === 'email-signin' || step === 'email-signup' || step === 'phone') {
                setStep('method');
                setErrors({});
              } else if (step === 'otp') {
                setStep('phone');
                setOtp(['', '', '', '', '', '']);
              } else if (step === 'profile') {
                if (email && password) {
                  setStep('email-signup');
                } else {
                  setStep('otp');
                }
              } else {
                router.back();
              }
            }}
          >
            <ArrowLeft size={24} color="#1E3A5F" />
          </TouchableOpacity>

          {step === 'method' && renderMethodStep()}
          {step === 'email-signin' && renderEmailSignInStep()}
          {step === 'email-signup' && renderEmailSignUpStep()}
          {step === 'phone' && renderPhoneStep()}
          {step === 'otp' && renderOtpStep()}
          {step === 'profile' && renderProfileStep()}
        </ScrollView>

        {step !== 'method' && (
          <View style={styles.bottomContainer}>
            <TouchableOpacity
              style={[styles.continueButton, isButtonDisabled() && styles.continueButtonDisabled]}
              onPress={handleButtonPress}
              activeOpacity={0.9}
              disabled={isButtonDisabled()}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.continueButtonText}>{getButtonText()}</Text>
                  <ChevronRight size={20} color="#fff" />
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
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
    paddingBottom: 120,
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
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: '#0F172A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748B',
    lineHeight: 24,
  },
  formContainer: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#374151',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  countryCode: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500' as const,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 12,
  },
  infoCardContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#1E40AF',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    color: '#3B82F6',
    lineHeight: 20,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
  },
  otpInput: {
    flex: 1,
    height: 56,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '600' as const,
    color: '#0F172A',
  },
  otpInputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  otpErrorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 12,
    textAlign: 'center',
  },
  resendButton: {
    marginTop: 20,
    alignItems: 'center',
  },
  resendText: {
    fontSize: 14,
    color: '#1E3A5F',
    fontWeight: '500' as const,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 24,
    gap: 8,
    alignSelf: 'flex-start',
  },
  verifiedText: {
    fontSize: 13,
    color: '#059669',
    fontWeight: '500' as const,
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
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E3A5F',
    borderRadius: 14,
    paddingVertical: 16,
    gap: 8,
  },
  continueButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#fff',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  dividerText: {
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500' as const,
  },
  appleButton: {
    width: '100%',
    height: 50,
  },
  customAppleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
    borderRadius: 12,
    height: 50,
    gap: 10,
  },
  customAppleButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#fff',
  },
  methodContainer: {
    gap: 12,
    marginTop: 8,
  },
  methodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    gap: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  methodIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodContent: {
    flex: 1,
  },
  methodTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#0F172A',
    marginBottom: 2,
  },
  methodDescription: {
    fontSize: 13,
    color: '#64748B',
  },
  linkButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  linkText: {
    fontSize: 14,
    color: '#1E3A5F',
    fontWeight: '500' as const,
  },
});
