import { supabase } from './supabase';

const taskFromRow = (r) => ({
  id: r.id,
  bookingId: r.booking_id,
  task: r.task,
  category: r.category,
  done: r.is_done,
  doneBy: r.done_by_name,
  doneAt: r.done_at,
  sort: r.sort_order,
});

const templateFromRow = (r) => ({
  id: r.id,
  categoryId: r.category_id,
  task: r.task,
  category: r.task_category,
  sort: r.sort_order,
  active: r.is_active,
});

// { [bookingDbId]: { done, total } } for every booking you are allowed to see
export async function fetchTaskCounts() {
  const { data, error } = await supabase.rpc('task_counts');
  if (error) return { error, counts: {} };
  const counts = {};
  (data || []).forEach((r) => {
    counts[r.booking_id] = { total: r.total, done: r.done };
  });
  return { counts };
}

export async function fetchTasks(bookingId) {
  const { data, error } = await supabase
    .from('booking_tasks')
    .select('*')
    .eq('booking_id', bookingId)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  if (error) return { error, tasks: [] };
  return { tasks: data.map(taskFromRow) };
}

export async function addTask(bookingId, task, category, sort) {
  const { data, error } = await supabase
    .from('booking_tasks')
    .insert({ booking_id: bookingId, task, category, sort_order: sort })
    .select()
    .single();
  if (error) return { error };
  return { task: taskFromRow(data) };
}

export async function setTaskDone(id, done) {
  const { data, error } = await supabase
    .from('booking_tasks')
    .update({ is_done: done })
    .eq('id', id)
    .select()
    .single();
  if (error) return { error };
  return { task: taskFromRow(data) };
}

export async function deleteTask(id) {
  const { data, error } = await supabase.from('booking_tasks').delete().eq('id', id).select();
  if (error) return { error };
  if (!data || data.length === 0) return { error: { message: 'Nothing was removed.' } };
  return {};
}

export async function seedTasks(bookingId) {
  const { data, error } = await supabase.rpc('seed_booking_tasks', { b_id: bookingId });
  if (error) return { error };
  return { added: data || 0 };
}

// ----- Default checklist template (admin) -----
export async function fetchTemplates() {
  const { data, error } = await supabase
    .from('task_templates')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  if (error) return { error, templates: [] };
  return { templates: data.map(templateFromRow) };
}

export async function saveTemplate(t, id) {
  const query = id
    ? supabase
        .from('task_templates')
        .update({ task: t.task, task_category: t.category, category_id: t.categoryId })
        .eq('id', id)
    : supabase.from('task_templates').insert({
        task: t.task,
        task_category: t.category,
        category_id: t.categoryId,
        sort_order: t.sort,
      });
  const { data, error } = await query.select().single();
  if (error) return { error };
  return { template: templateFromRow(data) };
}

export async function setTemplateActive(id, active) {
  const { data, error } = await supabase
    .from('task_templates')
    .update({ is_active: active })
    .eq('id', id)
    .select()
    .single();
  if (error) return { error };
  return { template: templateFromRow(data) };
}