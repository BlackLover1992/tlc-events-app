import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import { signIn, signUp } from '../authApi';

export default function LoginScreen({ onLogin }) {
  const [mode, setMode] = useState('WELCOME'); // WELCOME, LOGIN, SIGNUP
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (loading) return;
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!cleanEmail || !password || (mode === 'SIGNUP' && !cleanName)) {
      showAlert('Missing Fields', 'Please fill in all required information.');
      return;
    }
    if (mode === 'SIGNUP' && password.length < 6) {
      showAlert('Password too short', 'Please use at least 6 characters.');
      return;
    }

    setLoading(true);
    const result =
      mode === 'SIGNUP'
        ? await signUp(cleanName, cleanEmail, password)
        : await signIn(cleanEmail, password);
    setLoading(false);

    if (result.error) {
      showAlert(
        mode === 'SIGNUP' ? 'Sign up failed' : 'Login failed',
        result.error.message || 'Something went wrong. Please try again.'
      );
      return;
    }

    if (result.needsConfirmation) {
      showAlert(
        'Check your email',
        'We sent you a confirmation link. Open it, then come back and log in.',
        () => setMode('LOGIN')
      );
      return;
    }

    setPassword('');
    onLogin(result.user);
  };

  const goBack = () => setMode('WELCOME');

  // WELCOME SCREEN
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

  // LOGIN / SIGNUP FORM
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
          <TextInput
            style={styles.input}
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.inputLabel}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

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
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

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
  formTitle: { fontSize: 26, fontWeight: 'bold', color: COLORS.plum, marginBottom: 16 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: COLORS.plum, marginBottom: 6 },
  input: { backgroundColor: COLORS.soft, borderRadius: 12, padding: 14, fontSize: 15, color: COLORS.plum, marginBottom: 14 },
  switchContainer: { marginTop: 16, paddingVertical: 10, alignItems: 'center' },
  switchModeText: { color: COLORS.gray, fontSize: 14, textAlign: 'center' },
  linkText: { color: COLORS.rose, fontWeight: 'bold' },
});