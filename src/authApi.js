import { supabase } from './supabase';

async function loadProfile(authUser) {
  const { data, error } = await supabase
    .from('profiles')
    .select('full_name, email, role')
    .eq('id', authUser.id)
    .single();
  if (error) return { error };
  return {
    user: {
      id: authUser.id,
      name: data.full_name,
      email: data.email || authUser.email,
      role: data.role,
    },
  };
}

// Called when the app opens: returns the saved login, if there is one
export async function restoreSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data?.session?.user) return { user: null };
  const result = await loadProfile(data.session.user);
  if (result.error) return { user: null };
  return { user: result.user };
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const unconfirmed =
      error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message || '');
    return { error, unconfirmed };
  }
  return loadProfile(data.user);
}

export async function signUp(name, email, password) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name } },
  });
  if (error) return { error };
  if (!data.session) return { needsConfirmation: true };
  return loadProfile(data.user);
}

export async function verifySignupCode(email, code) {
  let firstError = null;
  for (const type of ['signup', 'email']) {
    const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type });
    if (!error && data?.user) return loadProfile(data.user);
    if (!firstError) firstError = error;
  }
  return { error: firstError || { message: 'Invalid or expired code.' } };
}

export async function resendSignupCode(email) {
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  return { error };
}

export async function requestPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  return { error };
}

export async function verifyResetCode(email, code) {
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'recovery' });
  return { error };
}

export async function setNewPassword(password) {
  const { error } = await supabase.auth.updateUser({ password });
  return { error };
}

export async function signOut() {
  await supabase.auth.signOut();
}