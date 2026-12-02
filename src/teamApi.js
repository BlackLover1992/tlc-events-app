import { supabase } from './supabase';

const fromRow = (r) => ({
  id: r.id,
  name: r.full_name,
  email: r.email || '',
  role: r.role,
  createdAt: r.created_at,
});

export async function fetchTeam() {
  const { data, error } = await supabase.rpc('team_directory');
  if (error) return { error, team: [] };
  return { team: (data || []).map(fromRow) };
}

export async function setUserRole(id, role) {
  const { error } = await supabase.rpc('set_user_role', { target: id, new_role: role });
  if (error) return { error };
  return {};
}