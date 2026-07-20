import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Check, ChevronLeft, Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { CargoLogo } from '../components/CargoLogo';
import { Screen } from '../components/Screen';
import { AuthField } from '../components/auth/AuthField';
import { OtpInput } from '../components/auth/OtpInput';
import { ApiError } from '../types/auth';

type AuthMode = 'signin' | 'signup' | 'signup-verify' | 'forgot' | 'reset';

export function AuthScreen() {
  const { colors } = useTheme();
  const {
    login,
    startSignup,
    verifySignup,
    resendSignupOtp,
    forgotPassword,
    resetPassword,
    isSubmitting,
    authError,
    authMessage,
    clearError,
    clearMessage,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    clearError();
    clearMessage();
    setLocalError(null);
    setMode(next);
  };

  const handleSubmit = async () => {
    clearError();
    clearMessage();
    setLocalError(null);

    try {
      if (mode === 'signin') {
        await login(email.trim(), password);
      } else if (mode === 'signup') {
        if (!agreedToTerms) {
          setLocalError('Please agree to the Terms of Service and Privacy Policy');
          return;
        }
        if (!fullName.trim() || !companyName.trim()) {
          setLocalError('Enter your name and company name');
          return;
        }
        if (password !== confirmPassword) {
          setLocalError('Passwords do not match');
          return;
        }
        if (password.length < 6) {
          setLocalError('Password must be at least 6 characters');
          return;
        }
        await startSignup(fullName.trim(), email.trim(), password, companyName.trim());
        setResetCode('');
        setMode('signup-verify');
      } else if (mode === 'signup-verify') {
        if (resetCode.length !== 6) {
          setLocalError('Enter the 6-digit code from your email');
          return;
        }
        await verifySignup(email.trim(), resetCode.trim());
      } else if (mode === 'forgot') {
        await forgotPassword(email.trim());
        setMode('reset');
      } else if (mode === 'reset') {
        if (resetCode.length !== 6) {
          setLocalError('Enter the 6-digit code from your email');
          return;
        }
        await resetPassword(email.trim(), resetCode.trim(), password);
        setPassword('');
        setConfirmPassword('');
        setResetCode('');
        setMode('signin');
      }
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setLocalError('Something went wrong. Please try again.');
      }
    }
  };

  const displayError = localError || authError;

  const headerTitle =
    mode === 'signup'
      ? 'Create account'
      : mode === 'signup-verify'
        ? 'Verify email'
        : mode === 'forgot'
          ? 'Forgot password'
          : mode === 'reset'
            ? 'Verify your email'
            : null;

  const heroTitle =
    mode === 'signin'
      ? 'Welcome back'
      : mode === 'signup'
        ? 'Set up your company'
        : mode === 'signup-verify'
          ? 'Verify your email'
          : mode === 'forgot'
            ? 'Reset your password'
            : 'Verify your email';

  const heroSubtitle =
    mode === 'signin'
      ? 'Sign in to manage your fleet operations.'
      : mode === 'signup'
        ? 'We email a code first. Your company starts empty — only your data.'
        : mode === 'signup-verify'
          ? `Enter the code sent to ${email || 'your email'}. Account is created after verify.`
          : mode === 'forgot'
            ? 'Enter your work email and we will send a 6-digit reset code.'
            : `We sent a 6-digit code to ${email || 'your email'}. Enter it below to continue.`;

  const buttonLabel =
    mode === 'signin'
      ? 'Sign in'
      : mode === 'signup'
        ? 'Send verification code'
        : mode === 'signup-verify'
          ? 'Verify & create company'
          : mode === 'forgot'
            ? 'Send reset code'
            : 'Verify & continue';

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={[styles.container, { backgroundColor: colors.background }]}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {(mode === 'signup' ||
            mode === 'signup-verify' ||
            mode === 'forgot' ||
            mode === 'reset') && (
            <TouchableOpacity
              onPress={() => switchMode(mode === 'signup-verify' ? 'signup' : 'signin')}
              style={[styles.backButton, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <ChevronLeft size={20} color={colors.foreground} />
            </TouchableOpacity>
          )}

          {headerTitle && (
            <Text style={[styles.navTitle, { color: colors.foreground }]}>{headerTitle}</Text>
          )}

          <View style={styles.hero}>
            {(mode === 'signin' || mode === 'signup') && (
              <CargoLogo size="md" showLabel style={styles.logo} />
            )}
            <Text style={[styles.heroTitle, { color: colors.foreground }]}>{heroTitle}</Text>
            <Text style={[styles.heroSubtitle, { color: colors['muted-foreground'] }]}>
              {heroSubtitle}
            </Text>
          </View>

          {displayError && (
            <View
              style={[
                styles.banner,
                { backgroundColor: `${colors.destructive}12`, borderColor: colors.destructive },
              ]}
            >
              <Text style={[styles.bannerText, { color: colors.destructive }]}>{displayError}</Text>
            </View>
          )}

          {authMessage && (
            <View
              style={[
                styles.banner,
                { backgroundColor: `${colors.success}12`, borderColor: colors.success },
              ]}
            >
              <Text style={[styles.bannerText, { color: colors.success }]}>{authMessage}</Text>
            </View>
          )}

          <View style={styles.form}>
            {mode === 'signup' && (
              <>
                <AuthField
                  label="Your name"
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Alex Morgan"
                  autoCapitalize="words"
                />
                <AuthField
                  label="Carrier / company name"
                  value={companyName}
                  onChangeText={setCompanyName}
                  placeholder="Northshore Logistics"
                  autoCapitalize="words"
                />
              </>
            )}

            {(mode === 'signin' || mode === 'signup' || mode === 'forgot') && (
              <AuthField
                label="Work email"
                value={email}
                onChangeText={setEmail}
                placeholder="alex@company.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            )}

            {(mode === 'reset' || mode === 'signup-verify') && (
              <View style={styles.otpBlock}>
                <OtpInput value={resetCode} onChange={setResetCode} />
              </View>
            )}

            {(mode === 'signin' || mode === 'signup' || mode === 'reset') && (
              <AuthField
                label={mode === 'reset' ? 'New password' : 'Password'}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                secureTextEntry={!showPassword}
                trailing={
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                    {showPassword ? (
                      <EyeOff size={18} color={colors['muted-foreground']} />
                    ) : (
                      <Eye size={18} color={colors['muted-foreground']} />
                    )}
                  </TouchableOpacity>
                }
              />
            )}

            {mode === 'signup' && (
              <AuthField
                label="Confirm password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="••••••••"
                secureTextEntry={!showConfirmPassword}
                trailing={
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    hitSlop={8}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} color={colors['muted-foreground']} />
                    ) : (
                      <Eye size={18} color={colors['muted-foreground']} />
                    )}
                  </TouchableOpacity>
                }
              />
            )}

            {mode === 'signin' && (
              <TouchableOpacity onPress={() => switchMode('forgot')} style={styles.forgotButton}>
                <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot password?</Text>
              </TouchableOpacity>
            )}

            {mode === 'signup' && (
              <TouchableOpacity
                onPress={() => setAgreedToTerms(!agreedToTerms)}
                style={styles.termsRow}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.checkbox,
                    {
                      backgroundColor: agreedToTerms ? colors.primary : colors.card,
                      borderColor: agreedToTerms ? colors.primary : colors.border,
                    },
                  ]}
                >
                  {agreedToTerms && (
                    <Check size={12} color={colors['primary-foreground']} strokeWidth={3} />
                  )}
                </View>
                <Text style={[styles.termsText, { color: colors['muted-foreground'] }]}>
                  I agree to the Terms of Service and Privacy Policy.
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={[
                styles.submitButton,
                { backgroundColor: colors.primary, opacity: isSubmitting ? 0.75 : 1 },
              ]}
              activeOpacity={0.9}
            >
              {isSubmitting ? (
                <ActivityIndicator color={colors['primary-foreground']} />
              ) : (
                <Text style={[styles.submitText, { color: colors['primary-foreground'] }]}>
                  {buttonLabel}
                </Text>
              )}
            </TouchableOpacity>

            {mode === 'signup-verify' && (
              <TouchableOpacity
                onPress={async () => {
                  try {
                    await resendSignupOtp(email.trim());
                  } catch {
                    /* context shows error */
                  }
                }}
                disabled={isSubmitting}
                style={styles.forgotButton}
              >
                <Text style={[styles.forgotText, { color: colors.primary }]}>Resend code</Text>
              </TouchableOpacity>
            )}
          </View>

          {(mode === 'signin' || mode === 'signup') && (
            <View style={styles.footer}>
              <Text style={[styles.footerText, { color: colors['muted-foreground'] }]}>
                {mode === 'signup' ? 'Already have an account? ' : 'New carrier? '}
              </Text>
              <TouchableOpacity
                onPress={() => switchMode(mode === 'signup' ? 'signin' : 'signup')}
                disabled={isSubmitting}
              >
                <Text style={[styles.footerLink, { color: colors.primary }]}>
                  {mode === 'signup' ? 'Sign in' : 'Create company'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: -40,
    marginBottom: 8,
  },
  hero: {
    gap: 10,
    marginTop: 8,
  },
  logo: {
    marginBottom: 8,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    lineHeight: 34,
  },
  heroSubtitle: {
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 340,
  },
  banner: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  bannerText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  form: {
    gap: 18,
  },
  otpBlock: {
    paddingVertical: 8,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: -6,
  },
  forgotText: {
    fontSize: 14,
    fontWeight: '600',
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: -4,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  termsText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  submitButton: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    minHeight: 54,
    justifyContent: 'center',
    marginTop: 4,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 8,
  },
  footerText: {
    fontSize: 14,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '600',
  },
});
