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

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error };
  return loadProfile(data.user);
}

export async function signUp(name, email, password) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name } },
  });
  if (error) return { error };
  // If email confirmation is on, there is no session yet
  if (!data.session) return { needsConfirmation: true };
  return loadProfile(data.user);
}

export async function signOut() {
  await supabase.auth.signOut();
}