import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { COLORS } from '../theme';
import { SAMPLE_USER } from '../data';
import { showAlert } from '../notify';

// Works on both phone and web (the built-in Alert does nothing on web)
const Alert = {
  alert: (title, message, buttons) => showAlert(title, message, buttons?.[0]?.onPress),
};

export default function LoginScreen({ onLogin }) {
  // Navigation Modes
  const [mode, setMode] = useState('WELCOME'); // WELCOME, LOGIN, SIGNUP, FORGOT, VERIFY_CODE, LINK_SENT, NEW_PASSWORD

  // Auth Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Password Reset State
  const [resetMethod, setResetMethod] = useState('EMAIL_CODE'); // EMAIL_CODE, SMS_CODE, EMAIL_LINK
  const [resetTarget, setResetTarget] = useState(''); // Email or Phone
  const [inputOtp, setInputOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Demo Constants
  const DEMO_OTP = '1234';

  // ============================================================
  // HANDLERS
  // ============================================================

  const handleAuth = () => {
    if (!email || !password || (mode === 'SIGNUP' && !name)) {
      Alert.alert('Missing Fields', 'Please fill in all required information.');
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    let role = 'Client';
    let assignedName = name || 'Valued Client';

    if (cleanEmail.includes('admin')) { role = 'Admin'; assignedName = name || 'TLC Administrator'; }
    else if (cleanEmail.includes('staff')) { role = 'Staff'; assignedName = name || 'TLC Coordinator'; }

    onLogin({ ...SAMPLE_USER, name: assignedName, email: cleanEmail, role });
  };

  const handleSendReset = () => {
    if (!resetTarget.trim()) {
      Alert.alert('Required', resetMethod === 'SMS_CODE' ? 'Enter your registered mobile number.' : 'Enter your registered email address.');
      return;
    }

    if (resetMethod === 'EMAIL_LINK') {
      setMode('LINK_SENT');
    } else {
      Alert.alert('Code Sent!', `Your 4-digit verification code is: ${DEMO_OTP}`, [
        { text: 'OK', onPress: () => setMode('VERIFY_CODE') }
      ]);
    }
  };

  const handleVerifyOtp = () => {
    if (inputOtp.trim() === DEMO_OTP) {
      setInputOtp('');
      setMode('NEW_PASSWORD');
    } else {
      Alert.alert('Invalid Code', `The code is incorrect. (Hint: ${DEMO_OTP})`);
    }
  };

  const handleSavePassword = () => {
    if (!newPassword || !confirmPassword) { Alert.alert('Error', 'Please fill both fields.'); return; }
    if (newPassword !== confirmPassword) { Alert.alert('Mismatch', 'Passwords do not match.'); return; }

    Alert.alert('Success!', 'Password updated. You can now log in.', [
      { text: 'Log In', onPress: () => { setPassword(newPassword); setNewPassword(''); setConfirmPassword(''); setMode('LOGIN'); } }
    ]);
  };

  const goBack = () => {
    if (mode === 'LOGIN' || mode === 'SIGNUP') setMode('WELCOME');
    else if (mode === 'FORGOT') setMode('LOGIN');
    else if (mode === 'VERIFY_CODE') setMode('FORGOT');
    else if (mode === 'LINK_SENT') setMode('LOGIN');
    else if (mode === 'NEW_PASSWORD') setMode('LOGIN');
    else setMode('WELCOME');
  };

  // ============================================================
  // VIEWS
  // ============================================================

  // 1. WELCOME SCREEN
  if (mode === 'WELCOME') {
    return (
      <View style={styles.container}>
        <View style={styles.welcomeBox}>
          <Text style={styles.brandTitle}>TLC</Text>
          <Text style={styles.brandSubtitle}>Events and Party Needs Shop</Text>
          <Text style={styles.tagline}>Event Expert with a Big Heart</Text>
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={() => setMode('LOGIN')}>
              <Text style={styles.primaryBtnText}>Login</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.8} onPress={() => setMode('SIGNUP')}>
              <Text style={styles.secondaryBtnText}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // 2. FORGOT PASSWORD - METHOD SELECTION
  if (mode === 'FORGOT') {
    return (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={goBack} style={styles.backButton} activeOpacity={0.6} hitSlop={{top:10,bottom:10,left:10,right:10}}>
            <Text style={styles.backText}>‹ Back to Login</Text>
          </TouchableOpacity>

          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Reset Password</Text>
            <Text style={styles.formSubtitle}>Choose how to receive your reset instructions:</Text>

            {/* Method Tabs */}
            <View style={styles.methodTabRow}>
              {[
                { id: 'EMAIL_CODE', label: '✉️ Email Code' },
                { id: 'SMS_CODE', label: '📱 Mobile SMS' },
                { id: 'EMAIL_LINK', label: '🔗 Magic Link' }
              ].map((m) => (
                <TouchableOpacity
                  key={m.id}
                  style={[styles.methodTab, resetMethod === m.id && styles.methodTabActive]}
                  onPress={() => setResetMethod(m.id)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.methodTabText, resetMethod === m.id && styles.methodTabTextActive]}>{m.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Dynamic Input */}
            <Text style={styles.inputLabel}>{resetMethod === 'SMS_CODE' ? 'Registered Mobile Number' : 'Registered Email Address'}</Text>
            <TextInput
              style={styles.input}
              placeholder={resetMethod === 'SMS_CODE' ? '+63 912 345 6789' : 'you@example.com'}
              value={resetTarget}
              onChangeText={setResetTarget}
              keyboardType={resetMethod === 'SMS_CODE' ? 'phone-pad' : 'email-address'}
              autoCapitalize="none"
            />

            <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={handleSendReset}>
              <Text style={styles.primaryBtnText}>{resetMethod === 'EMAIL_LINK' ? 'Send Reset Link' : 'Send Code'}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // 3. MAGIC LINK SENT - SIMULATED INBOX
  if (mode === 'LINK_SENT') {
    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <TouchableOpacity onPress={goBack} style={styles.backButton} activeOpacity={0.6} hitSlop={{top:10,bottom:10,left:10,right:10}}>
            <Text style={styles.backText}>‹ Back to Login</Text>
          </TouchableOpacity>

          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Check Your Email</Text>
            <Text style={styles.formSubtitle}>A password reset link was sent to <Text style={{fontWeight:'bold', color:COLORS.plum}}>{resetTarget || 'your email'}</Text>.</Text>

            {/* Simulated Email Card */}
            <View style={styles.simulatedEmailBox}>
              <View style={styles.emailHeader}>
                <Text style={styles.emailSender}>TLC Support &lt;no-reply@tlcevents.com&gt;</Text>
                <Text style={styles.emailSubject}>Subject: Password Reset Request</Text>
              </View>
              <Text style={styles.emailBody}>
                Hello! We received a request to reset your TLC account password. Click the button below to choose a new password:
              </Text>

              {/* Clean Hyperlink Button - Short Text */}
              <TouchableOpacity
                style={styles.hyperlinkButton}
                activeOpacity={0.7}
                onPress={() => setMode('NEW_PASSWORD')}
              >
                <Text style={styles.hyperlinkText}>🔗 Reset Password Link</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.hintText}>Tap the button above to open the reset page.</Text>
          </View>
        </ScrollView>
      </View>
    );
  }

  // 4. OTP VERIFICATION
  if (mode === 'VERIFY_CODE') {
    return (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={goBack} style={styles.backButton} activeOpacity={0.6} hitSlop={{top:10,bottom:10,left:10,right:10}}>
            <Text style={styles.backText}>‹ Back</Text>
          </TouchableOpacity>

          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Enter Verification Code</Text>
            <Text style={styles.formSubtitle}>Enter the 4-digit code sent to {resetTarget}.</Text>

            <Text style={styles.inputLabel}>4-Digit Security Code</Text>
            <TextInput
              style={[styles.input, styles.otpInput]}
              placeholder="1234"
              value={inputOtp}
              onChangeText={setInputOtp}
              keyboardType="number-pad"
              maxLength={4}
            />

            <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={handleVerifyOtp}>
              <Text style={styles.primaryBtnText}>Verify Code</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // 5. SET NEW PASSWORD
  if (mode === 'NEW_PASSWORD') {
    return (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Set New Password</Text>
            <Text style={styles.formSubtitle}>Your identity is verified. Create a secure new password.</Text>

            <Text style={styles.inputLabel}>New Password</Text>
            <TextInput style={styles.input} placeholder="••••••••" value={newPassword} onChangeText={setNewPassword} secureTextEntry />

            <Text style={styles.inputLabel}>Confirm New Password</Text>
            <TextInput style={styles.input} placeholder="••••••••" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />

            <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={handleSavePassword}>
              <Text style={styles.primaryBtnText}>Save New Password</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // 6. LOGIN / SIGNUP FORM
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <TouchableOpacity
          onPress={goBack}
          style={styles.backButton}
          activeOpacity={0.6}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{mode === 'SIGNUP' ? 'Create Account' : 'Welcome Back'}</Text>

          {mode === 'SIGNUP' && (
            <View>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput style={styles.input} placeholder="Juan Dela Cruz" value={name} onChangeText={setName} />
            </View>
          )}

          <Text style={styles.inputLabel}>Email Address</Text>
          <TextInput style={styles.input} placeholder="you@example.com" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />

          <Text style={styles.inputLabel}>Password</Text>
          <TextInput style={styles.input} placeholder="••••••••" value={password} onChangeText={setPassword} secureTextEntry />

          {/* FORGOT PASSWORD LINK */}
          {mode === 'LOGIN' && (
            <TouchableOpacity
              style={styles.forgotBtn}
              activeOpacity={0.6}
              onPress={() => { setResetTarget(email); setMode('FORGOT'); }}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.8} onPress={handleAuth}>
            <Text style={styles.primaryBtnText}>{mode === 'SIGNUP' ? 'Sign Up' : 'Log In'}</Text>
          </TouchableOpacity>

          {/* INSTANT SWITCH LINK */}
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
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ============================================================
// STYLES
// ============================================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl },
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
  formTitle: { fontSize: 26, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  formSubtitle: { fontSize: 13, color: COLORS.gray, marginBottom: 20, lineHeight: 18 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: COLORS.plum, marginBottom: 6 },
  input: { backgroundColor: COLORS.soft, borderRadius: 12, padding: 14, fontSize: 15, color: COLORS.plum, marginBottom: 14 },
  otpInput: { fontSize: 24, textAlign: 'center', letterSpacing: 8, fontWeight: 'bold' },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 16, marginTop: -4 },
  forgotText: { fontSize: 13, color: COLORS.rose, fontWeight: '600' },
  switchContainer: { marginTop: 16, paddingVertical: 10, alignItems: 'center' },
  switchModeText: { color: COLORS.gray, fontSize: 14, textAlign: 'center' },
  linkText: { color: COLORS.rose, fontWeight: 'bold' },

  // Method Tabs
  methodTabRow: { flexDirection: 'row', gap: 6, marginBottom: 20 },
  methodTab: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: COLORS.soft, alignItems: 'center' },
  methodTabActive: { backgroundColor: COLORS.rose },
  methodTabText: { fontSize: 11, fontWeight: '600', color: COLORS.plum },
  methodTabTextActive: { color: COLORS.white },

  // Simulated Email
  simulatedEmailBox: { backgroundColor: COLORS.pearl, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.soft, marginVertical: 14 },
  emailHeader: { borderBottomWidth: 1, borderBottomColor: COLORS.soft, paddingBottom: 8, marginBottom: 10 },
  emailSender: { fontSize: 11, color: COLORS.gray, fontStyle: 'italic' },
  emailSubject: { fontSize: 13, fontWeight: 'bold', color: COLORS.plum, marginTop: 2 },
  emailBody: { fontSize: 13, color: COLORS.plum, lineHeight: 18, marginBottom: 16 },
  hyperlinkButton: { backgroundColor: COLORS.rose, borderRadius: 10, paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center' },
  hyperlinkText: { color: COLORS.white, fontWeight: 'bold', fontSize: 14 },
  hintText: { fontSize: 12, color: COLORS.gray, fontStyle: 'italic', textAlign: 'center', marginTop: 10 }
});