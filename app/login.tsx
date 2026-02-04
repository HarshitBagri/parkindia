import { StyleSheet, Text, View, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { User, Phone, Mail, ArrowLeft, ChevronRight, Shield, Lock, Eye, EyeOff } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import * as AppleAuthentication from 'expo-apple-authentication';

type AuthStep = 'method' | 'phone' | 'email-signin' | 'email-signup' | 'otp' | 'profile';

export default function LoginScreen() {
  const router = useRouter();
  const { colors } = useTheme();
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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; email?: string; password?: string; confirmPassword?: string; otp?: string; name?: string }>({});

  const otpInputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (Platform.OS === 'ios') {
      AppleAuthentication.isAvailableAsync().then(setIsAppleAvailable);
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
      // Show confirmation message
      Alert.alert(
        'Check Your Email',
        'We sent a confirmation link to ' + email + '. Please click the link to verify your account before signing in.',
        [
          {
            text: 'OK',
            onPress: () => {
              setStep('email-signin');
              setPassword('');
              setConfirmPassword('');
            }
          }
        ]
      );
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
        <Text style={[styles.title, { color: colors.text }]}>Welcome to ParkEasy!</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Choose your preferred sign-in method
        </Text>
      </View>

      <View style={styles.methodContainer}>
        <TouchableOpacity
          style={[styles.methodButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => setStep('email-signin')}
          activeOpacity={0.7}
        >
          <View style={[styles.methodIconContainer, { backgroundColor: colors.primaryLight }]}>
            <Mail size={24} color={colors.primary} />
          </View>
          <View style={styles.methodContent}>
            <Text style={[styles.methodTitle, { color: colors.text }]}>Email</Text>
            <Text style={[styles.methodDescription, { color: colors.textSecondary }]}>Sign in with email and password</Text>
          </View>
          <ChevronRight size={20} color={colors.textTertiary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.methodButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => setStep('phone')}
          activeOpacity={0.7}
        >
          <View style={[styles.methodIconContainer, { backgroundColor: colors.primaryLight }]}>
            <Phone size={24} color={colors.primary} />
          </View>
          <View style={styles.methodContent}>
            <Text style={[styles.methodTitle, { color: colors.text }]}>Phone</Text>
            <Text style={[styles.methodDescription, { color: colors.textSecondary }]}>Verify with OTP on your mobile</Text>
          </View>
          <ChevronRight size={20} color={colors.textTertiary} />
        </TouchableOpacity>
      </View>

      {isAppleAvailable && (
        <>
          <View style={styles.divider}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.dividerText, { color: colors.textTertiary }]}>or</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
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
              <Svg width={20} height={24} viewBox="0 0 814 1000">
                <Path
                  d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 781.5 0 643.5 0 515.5c0-200.1 130.3-306.4 258.6-306.4 68.1 0 124.8 44.7 167.6 44.7 40.8 0 104.4-47.5 181.8-47.5 29.4 0 134.7 2.6 204.1 98.6zM554.1 159.4c31.1-36.9 53.1-88.1 53.1-139.4 0-7.1-.6-14.3-1.9-20-50.6 1.9-110.8 33.7-147.1 75.8-28.7 32.5-55.1 83.7-55.1 135.7 0 7.8.6 15.6 1.3 18.2 2.6.6 6.5 1.3 10.4 1.3 45.4 0 102.5-30.4 139.3-71.6z"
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
        <Text style={[styles.title, { color: colors.text }]}>Sign In</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Enter your email and password to continue
        </Text>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Email</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border }, errors.email && styles.inputError]}>
            <Mail size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="your@email.com"
              placeholderTextColor={colors.textTertiary}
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
          <Text style={[styles.inputLabel, { color: colors.text }]}>Password</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border }, errors.password && styles.inputError]}>
            <Lock size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Enter your password"
              placeholderTextColor={colors.textTertiary}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors({ ...errors, password: undefined });
              }}
              secureTextEntry={!showPassword}
              editable={!isLoading}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={20} color={colors.textSecondary} /> : <Eye size={20} color={colors.textSecondary} />}
            </TouchableOpacity>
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
        <Text style={[styles.linkText, { color: colors.primary }]}>Don&apos;t have an account? Sign up</Text>
      </TouchableOpacity>
    </>
  );

  const renderEmailSignUpStep = () => (
    <>
      <View style={styles.headerContainer}>
        <Text style={[styles.title, { color: colors.text }]}>Create Account</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Sign up with your email to get started
        </Text>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Email</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border }, errors.email && styles.inputError]}>
            <Mail size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="your@email.com"
              placeholderTextColor={colors.textTertiary}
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
          <Text style={[styles.inputLabel, { color: colors.text }]}>Password</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border }, errors.password && styles.inputError]}>
            <Lock size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="At least 6 characters"
              placeholderTextColor={colors.textTertiary}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors({ ...errors, password: undefined });
              }}
              secureTextEntry={!showPassword}
              editable={!isLoading}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={20} color={colors.textSecondary} /> : <Eye size={20} color={colors.textSecondary} />}
            </TouchableOpacity>
          </View>
          {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>Confirm Password</Text>
          <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderColor: colors.border }, errors.confirmPassword && styles.inputError]}>
            <Lock size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Re-enter your password"
              placeholderTextColor={colors.textTertiary}
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: undefined });
              }}
              secureTextEntry={!showConfirmPassword}
              editable={!isLoading}
            />
            <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
              {showConfirmPassword ? <EyeOff size={20} color={colors.textSecondary} /> : <Eye size={20} color={colors.textSecondary} />}
            </TouchableOpacity>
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
            <ArrowLeft size={24} color={colors.text} />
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
