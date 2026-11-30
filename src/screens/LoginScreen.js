import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import { useResponsive } from '../useResponsive';
import {
  signIn,
  signUp,
  verifySignupCode,
  resendSignupCode,
  requestPasswordReset,
  verifyResetCode,
  setNewPassword as saveNewPassword,
  signOut,
} from '../authApi';

const MIN_PASSWORD = 8;
const PLACEHOLDER_COLOR = '#C4C4C4';

function BrandPanel() {
  return (
    <View style={styles.brandPanel}>
      <Text style={styles.panelTitle}>TLC</Text>
      <Text style={styles.panelSubtitle}>Events and Party Needs Shop</Text>
      <Text style={styles.panelTagline}>Event Expert with a Big Heart</Text>
    </View>
  );
}

// Shared page shell (kept outside LoginScreen so inputs don't lose focus while typing)
function FormScreen({ onBack, backLabel = '‹ Back', children }) {
  const { isWide } = useResponsive();

  const content = (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={isWide ? styles.innerWide : null}>
          <TouchableOpacity
            onPress={onBack}
            style={styles.backButton}
            activeOpacity={0.6}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.backText}>{backLabel}</Text>
          </TouchableOpacity>
          <View style={styles.formCard}>{children}</View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  if (!isWide) return content;

  return (
    <View style={styles.split}>
      <BrandPanel />
      <View style={styles.splitRight}>{content}</View>
    </View>
  );
}

export default function LoginScreen({ onLogin }) {
  const { isWide } = useResponsive();

  // WELCOME, LOGIN, SIGNUP, VERIFY_SIGNUP, FORGOT, VERIFY_RESET, NEW_PASSWORD
  const [mode, setMode] = useState('WELCOME');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [loading, setLoading] = useState(false);

  // Used to move from one field to the next when Enter is pressed
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const cleanEmail = email.trim().toLowerCase();

  const goBack = () => {
    setCode('');
    if (mode === 'LOGIN' || mode === 'SIGNUP') setMode('WELCOME');
    else if (mode === 'VERIFY_SIGNUP') setMode('LOGIN');
    else if (mode === 'FORGOT') setMode('LOGIN');
    else if (mode === 'VERIFY_RESET') setMode('FORGOT');
    else if (mode === 'NEW_PASSWORD') {
      signOut();
      setNewPass('');
      setConfirmPass('');
      setMode('LOGIN');
    } else setMode('WELCOME');
  };

  // ---------- Log in / Sign up ----------
  const handleAuth = async () => {
    if (loading) return;
    const cleanName = name.trim();

    if (!cleanEmail || !password || (mode === 'SIGNUP' && !cleanName)) {
      showAlert('Missing Fields', 'Please fill in all required information.');
      return;
    }
    if (mode === 'SIGNUP' && password.length < MIN_PASSWORD) {
      showAlert('Password too short', `Please use at least ${MIN_PASSWORD} characters.`);
      return;
    }

    setLoading(true);
    const result =
      mode === 'SIGNUP'
        ? await signUp(cleanName, cleanEmail, password)
        : await signIn(cleanEmail, password);
    setLoading(false);

    if (result.unconfirmed) {
      // Account exists but the email was never verified: send a fresh code
      await resendSignupCode(cleanEmail);
      setCode('');
      setMode('VERIFY_SIGNUP');
      showAlert('Verify your email', `Your email isn't verified yet. We sent a new code to ${cleanEmail}.`);
      return;
    }

    if (result.error) {
      showAlert(
        mode === 'SIGNUP' ? 'Sign up failed' : 'Login failed',
        result.error.message || 'Something went wrong. Please try again.'
      );
      return;
    }

    if (result.needsConfirmation) {
      setCode('');
      setMode('VERIFY_SIGNUP');
      showAlert('Check your email', `We sent a verification code to ${cleanEmail}.`);
      return;
    }

    setPassword('');
    onLogin(result.user);
  };

  // ---------- Verify sign-up code ----------
  const handleVerifySignup = async () => {
    if (loading) return;
    if (!code.trim()) {
      showAlert('Enter the code', 'Type the code from your email.');
      return;
    }
    setLoading(true);
    const result = await verifySignupCode(cleanEmail, code.trim());
    setLoading(false);

    if (result.error) {
      showAlert('Invalid code', 'That code is wrong or has expired. Check it or request a new one.');
      return;
    }
    setPassword('');
    setCode('');
    onLogin(result.user);
  };

  const handleResendSignup = async () => {
    const { error } = await resendSignupCode(cleanEmail);
    if (error) showAlert('Could not resend', error.message || 'Please wait a minute and try again.');
    else showAlert('New code sent', `We sent a new code to ${cleanEmail}.`);
  };

  // ---------- Forgot password ----------
  const handleSendReset = async () => {
    if (loading) return;
    if (!cleanEmail) {
      showAlert('Required', 'Enter your registered email address.');
      return;
    }
    setLoading(true);
    const { error } = await requestPasswordReset(cleanEmail);
    setLoading(false);

    if (error) {
      showAlert('Could not send code', error.message || 'Please wait a minute and try again.');
      return;
    }
    setCode('');
    setMode('VERIFY_RESET');
    showAlert('Check your email', `If an account exists for ${cleanEmail}, we sent a reset code to it.`);
  };

  const handleVerifyReset = async () => {
    if (loading) return;
    if (!code.trim()) {
      showAlert('Enter the code', 'Type the code from your email.');
      return;
    }
    setLoading(true);
    const { error } = await verifyResetCode(cleanEmail, code.trim());
    setLoading(false);

    if (error) {
      showAlert('Invalid code', 'That code is wrong or has expired. Check it or request a new one.');
      return;
    }
    setCode('');
    setMode('NEW_PASSWORD');
  };

  const handleSavePassword = async () => {
    if (loading) return;
    if (newPass.length < MIN_PASSWORD) {
      showAlert('Password too short', `Please use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (newPass !== confirmPass) {
      showAlert('Mismatch', 'Passwords do not match.');
      return;
    }
    setLoading(true);
    const { error } = await saveNewPassword(newPass);
    setLoading(false);

    if (error) {
      showAlert('Could not update password', error.message || 'Please try again.');
      return;
    }
    await signOut();
    setNewPass('');
    setConfirmPass('');
    setPassword('');
    showAlert('Password updated', 'You can now log in with your new password.', () => setMode('LOGIN'));
  };

  // ============================================================
  // VIEWS
  // ============================================================

  if (mode === 'WELCOME') {
    const buttons = (
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={() => setMode('LOGIN')}>
          <Text style={styles.primaryBtnText}>Login</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.8} onPress={() => setMode('SIGNUP')}>
          <Text style={styles.secondaryBtnText}>Sign Up</Text>
        </TouchableOpacity>
      </View>
    );

    if (isWide) {
      return (
        <View style={styles.split}>
          <BrandPanel />
          <View style={[styles.splitRight, styles.centerAll]}>
            <View style={styles.welcomeCardWide}>
              <Text style={styles.formTitle}>Welcome</Text>
              <Text style={styles.formSubtitle}>
                Log in or create an account to plan your event with TLC.
              </Text>
              {buttons}
            </View>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <View style={styles.welcomeBox}>
          <Text style={styles.brandTitle}>TLC</Text>
          <Text style={styles.brandSubtitle}>Events and Party Needs Shop</Text>
          <Text style={styles.tagline}>Event Expert with a Big Heart</Text>
          {buttons}
        </View>
      </View>
    );
  }

  if (mode === 'VERIFY_SIGNUP') {
    return (
      <FormScreen onBack={goBack} backLabel="‹ Back to Login">
        <Text style={styles.formTitle}>Verify Your Email</Text>
        <Text style={styles.formSubtitle}>Enter the code we sent to {cleanEmail}.</Text>

        <Text style={styles.inputLabel}>Verification Code</Text>
        <TextInput
          style={[styles.input, styles.otpInput]}
          placeholder="••••••"
          placeholderTextColor={PLACEHOLDER_COLOR}
          value={code}
          onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
          keyboardType="number-pad"
          maxLength={10}
          returnKeyType="go"
          onSubmitEditing={handleVerifySignup}
        />

        <TouchableOpacity
          style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
          activeOpacity={0.8}
          onPress={handleVerifySignup}
          disabled={loading}
        >
          <Text style={styles.primaryBtnText}>{loading ? 'Please wait...' : 'Verify & Continue'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.switchContainer} activeOpacity={0.6} onPress={handleResendSignup}>
          <Text style={styles.linkText}>Resend code</Text>
        </TouchableOpacity>
        <Text style={styles.hintText}>
          No email? Check your spam folder. If you already have an account, go back and log in, or use
          “Forgot password?”.
        </Text>
      </FormScreen>
    );
  }

  if (mode === 'FORGOT') {
    return (
      <FormScreen onBack={goBack} backLabel="‹ Back to Login">
        <Text style={styles.formTitle}>Reset Password</Text>
        <Text style={styles.formSubtitle}>Enter your email and we'll send you a reset code.</Text>

        <Text style={styles.inputLabel}>Email Address</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your email address"
          placeholderTextColor={PLACEHOLDER_COLOR}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          returnKeyType="go"
          onSubmitEditing={handleSendReset}
        />

        <TouchableOpacity
          style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
          activeOpacity={0.8}
          onPress={handleSendReset}
          disabled={loading}
        >
          <Text style={styles.primaryBtnText}>{loading ? 'Please wait...' : 'Send Code'}</Text>
        </TouchableOpacity>
      </FormScreen>
    );
  }

  if (mode === 'VERIFY_RESET') {
    return (
      <FormScreen onBack={goBack}>
        <Text style={styles.formTitle}>Enter Reset Code</Text>
        <Text style={styles.formSubtitle}>Enter the code we sent to {cleanEmail}.</Text>

        <Text style={styles.inputLabel}>Reset Code</Text>
        <TextInput
          style={[styles.input, styles.otpInput]}
          placeholder="••••••"
          placeholderTextColor={PLACEHOLDER_COLOR}
          value={code}
          onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
          keyboardType="number-pad"
          maxLength={10}
          returnKeyType="go"
          onSubmitEditing={handleVerifyReset}
        />

        <TouchableOpacity
          style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
          activeOpacity={0.8}
          onPress={handleVerifyReset}
          disabled={loading}
        >
          <Text style={styles.primaryBtnText}>{loading ? 'Please wait...' : 'Verify Code'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.switchContainer} activeOpacity={0.6} onPress={handleSendReset}>
          <Text style={styles.linkText}>Resend code</Text>
        </TouchableOpacity>
        <Text style={styles.hintText}>No email? Check your spam folder.</Text>
      </FormScreen>
    );
  }

  if (mode === 'NEW_PASSWORD') {
    return (
      <FormScreen onBack={goBack} backLabel="‹ Cancel">
        <Text style={styles.formTitle}>Set New Password</Text>
        <Text style={styles.formSubtitle}>
          Your identity is verified. Choose a new password of at least {MIN_PASSWORD} characters.
        </Text>

        <Text style={styles.inputLabel}>New Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your new password"
          placeholderTextColor={PLACEHOLDER_COLOR}
          value={newPass}
          onChangeText={setNewPass}
          secureTextEntry
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => confirmRef.current?.focus()}
        />

        <Text style={styles.inputLabel}>Confirm New Password</Text>
        <TextInput
          ref={confirmRef}
          style={styles.input}
          placeholder="Confirm your new password"
          placeholderTextColor={PLACEHOLDER_COLOR}
          value={confirmPass}
          onChangeText={setConfirmPass}
          secureTextEntry
          returnKeyType="go"
          onSubmitEditing={handleSavePassword}
        />

        <TouchableOpacity
          style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
          activeOpacity={0.8}
          onPress={handleSavePassword}
          disabled={loading}
        >
          <Text style={styles.primaryBtnText}>{loading ? 'Please wait...' : 'Save New Password'}</Text>
        </TouchableOpacity>
      </FormScreen>
    );
  }

  // LOGIN / SIGNUP FORM
  return (
    <FormScreen onBack={goBack}>
      <Text style={styles.formTitle}>{mode === 'SIGNUP' ? 'Create Account' : 'Welcome Back'}</Text>

      {mode === 'SIGNUP' && (
        <View>
          <Text style={styles.inputLabel}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your full name"
            placeholderTextColor={PLACEHOLDER_COLOR}
            value={name}
            onChangeText={setName}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => emailRef.current?.focus()}
          />
        </View>
      )}

      <Text style={styles.inputLabel}>Email Address</Text>
      <TextInput
        ref={emailRef}
        style={styles.input}
        placeholder="Enter your email address"
        placeholderTextColor={PLACEHOLDER_COLOR}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />

      <Text style={styles.inputLabel}>Password</Text>
      <TextInput
        ref={passwordRef}
        style={styles.input}
        placeholder="Enter your password"
        placeholderTextColor={PLACEHOLDER_COLOR}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        returnKeyType="go"
        onSubmitEditing={handleAuth}
      />

      {mode === 'LOGIN' && (
        <TouchableOpacity style={styles.forgotBtn} activeOpacity={0.6} onPress={() => setMode('FORGOT')}>
          <Text style={styles.forgotText}>Forgot password?</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
        activeOpacity={0.8}
        onPress={handleAuth}
        disabled={loading}
      >
        <Text style={styles.primaryBtnText}>
          {loading ? 'Please wait...' : mode === 'SIGNUP' ? 'Sign Up' : 'Log In'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.switchContainer}
        activeOpacity={0.6}
        hitSlop={{ top: 10, bottom: 10, left: 20, right: 20 }}
        onPress={() => setMode(mode === 'LOGIN' ? 'SIGNUP' : 'LOGIN')}
      >
        <Text style={styles.switchModeText}>
          {mode === 'LOGIN' ? "Don't have an account? " : 'Already have an account? '}
          <Text style={styles.linkText}>{mode === 'LOGIN' ? 'Sign Up' : 'Log In'}</Text>
        </Text>
      </TouchableOpacity>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl },

  // Desktop split layout
  split: { flex: 1, flexDirection: 'row', backgroundColor: COLORS.pearl },
  brandPanel: { flex: 1, backgroundColor: COLORS.rose, alignItems: 'center', justifyContent: 'center', padding: 48 },
  panelTitle: { fontSize: 96, fontWeight: 'bold', color: COLORS.white, letterSpacing: 6 },
  panelSubtitle: { fontSize: 20, fontWeight: '600', color: COLORS.white, marginTop: 4 },
  panelTagline: { fontSize: 15, fontStyle: 'italic', color: 'rgba(255,255,255,0.85)', marginTop: 8 },
  splitRight: { flex: 1 },
  centerAll: { justifyContent: 'center', alignItems: 'center', padding: 32 },
  innerWide: { width: '100%', maxWidth: 460, alignSelf: 'center' },
  welcomeCardWide: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 32,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },

  welcomeBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  brandTitle: { fontSize: 64, fontWeight: 'bold', color: COLORS.rose, letterSpacing: 3, marginBottom: 5 },
  brandSubtitle: { fontSize: 16, fontWeight: '600', color: COLORS.plum },
  tagline: { fontSize: 13, fontStyle: 'italic', color: COLORS.gray, marginBottom: 50 },
  buttonContainer: { width: '100%', gap: 15 },
  primaryBtn: { backgroundColor: COLORS.rose, borderRadius: 30, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  primaryBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  secondaryBtn: { backgroundColor: 'transparent', borderWidth: 2, borderColor: COLORS.rose, borderRadius: 30, paddingVertical: 16, alignItems: 'center' },
  secondaryBtnText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 16 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  backButton: { marginBottom: 20, alignSelf: 'flex-start', paddingRight: 20 },
  backText: { fontSize: 16, fontWeight: 'bold', color: COLORS.rose },
  formCard: { backgroundColor: COLORS.white, borderRadius: 24, padding: 24, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
  formTitle: { fontSize: 26, fontWeight: 'bold', color: COLORS.plum, marginBottom: 8 },
  formSubtitle: { fontSize: 13, color: COLORS.gray, marginBottom: 20, lineHeight: 18 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: COLORS.plum, marginBottom: 6 },
  input: { backgroundColor: COLORS.soft, borderRadius: 12, padding: 14, fontSize: 15, color: COLORS.plum, marginBottom: 14 },
  otpInput: { fontSize: 24, textAlign: 'center', letterSpacing: 8, fontWeight: 'bold' },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 16, marginTop: -4 },
  forgotText: { fontSize: 13, color: COLORS.rose, fontWeight: '600' },
  switchContainer: { marginTop: 16, paddingVertical: 10, alignItems: 'center' },
  switchModeText: { color: COLORS.gray, fontSize: 14, textAlign: 'center' },
  linkText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 14 },
  hintText: { fontSize: 12, color: COLORS.gray, fontStyle: 'italic', textAlign: 'center', marginTop: 4, lineHeight: 17 },
});