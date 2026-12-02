import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import { fetchTasks, addTask, setTaskDone, deleteTask, seedTasks } from '../tasksApi';

const PH = '#C4C4C4';
const shortDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export default function ChecklistPanel({ booking, onChanged }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [text, setText] = useState('');
  const [cat, setCat] = useState('General');
  const [busy, setBusy] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { tasks: list, error } = await fetchTasks(booking.dbId);
    setLoading(false);
    if (error) {
      setLoadError(true);
      return;
    }
    setLoadError(false);
    setTasks(list);
  }, [booking.dbId]);

  useEffect(() => {
    load();
  }, [load]);

  const changed = () => {
    if (onChanged) onChanged();
  };

  const doneCount = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  const cats = Array.from(new Set(['General', ...tasks.map((t) => t.category)]));

  const toggle = async (t) => {
    if (busy) return;
    setBusy(true);
    const { task, error } = await setTaskDone(t.id, !t.done);
    setBusy(false);
    if (error) return showAlert('Could not update', error.message || 'Please try again.');
    setTasks((prev) => prev.map((x) => (x.id === t.id ? task : x)));
    changed();
  };

  const add = async () => {
    const label = text.trim();
    if (!label) return showAlert('Enter a task', 'Type what needs to be done.');
    if (label.length > 200) return showAlert('Too long', 'Please keep a task under 200 characters.');
    if (busy) return;
    setBusy(true);
    const maxSort = tasks.reduce((m, t) => Math.max(m, t.sort), 0);
    const { task, error } = await addTask(booking.dbId, label, cat, maxSort + 10);
    setBusy(false);
    if (error) return showAlert('Could not add the task', error.message || 'Please try again.');
    setTasks((prev) => [...prev, task]);
    setText('');
    changed();
  };

  const remove = async (t) => {
    if (confirmId !== t.id) {
      setConfirmId(t.id);
      return;
    }
    if (busy) return;
    setBusy(true);
    const { error } = await deleteTask(t.id);
    setBusy(false);
    setConfirmId(null);
    if (error) return showAlert('Could not remove', error.message || 'Please try again.');
    setTasks((prev) => prev.filter((x) => x.id !== t.id));
    changed();
  };

  const loadDefaults = async () => {
    if (busy) return;
    setBusy(true);
    const { added, error } = await seedTasks(booking.dbId);
    setBusy(false);
    if (error) return showAlert('Could not load the default tasks', error.message || 'Please try again.');
    if (!added) {
      showAlert(
        'No default tasks',
        'No default tasks are set up for this event type. The admin can add them under Settings, Checklist Template, or you can add your own below.'
      );
    }
    await load();
    changed();
  };

  return (
    <View>
      <View style={styles.head}>
        <Text style={styles.title}>Event Checklist</Text>
        {tasks.length > 0 ? (
          <Text style={styles.count}>
            {doneCount}/{tasks.length} done · {pct}%
          </Text>
        ) : null}
      </View>

      {tasks.length > 0 && (
        <View style={styles.bar}>
          <View style={[styles.fill, { width: `${pct}%` }]} />
        </View>
      )}

      {loading && <Text style={styles.faint}>Loading...</Text>}

      {loadError && (
        <View>
          <Text style={styles.error}>Could not load the checklist.</Text>
          <TouchableOpacity onPress={load}>
            <Text style={styles.link}>Try again</Text>
          </TouchableOpacity>
        </View>
      )}

      {!loading && !loadError && tasks.length === 0 && (
        <View style={styles.emptyBox}>
          <Text style={styles.faint}>No tasks yet for this booking.</Text>
          <TouchableOpacity style={[styles.btnAlt, busy && styles.dim]} disabled={busy} onPress={loadDefaults}>
            <Text style={styles.btnAltText}>Load default tasks</Text>
          </TouchableOpacity>
        </View>
      )}

      {tasks.map((t) => (
        <View key={t.id} style={[styles.row, t.done && styles.rowDone]}>
          <TouchableOpacity style={styles.main} activeOpacity={0.7} disabled={busy} onPress={() => toggle(t)}>
            <Text style={styles.box}>{t.done ? '☑' : '☐'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.task, t.done && styles.taskDone]}>{t.task}</Text>
              <View style={styles.meta}>
                <Text style={styles.tag}>{t.category}</Text>
                {t.done && t.doneBy ? (
                  <Text style={styles.faint}>
                    Done by {t.doneBy}
                    {t.doneAt ? ` · ${shortDate(t.doneAt)}` : ''}
                  </Text>
                ) : null}
              </View>
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => remove(t)} disabled={busy}>
            <Text style={styles.remove}>{confirmId === t.id ? 'Tap again' : 'Remove'}</Text>
          </TouchableOpacity>
        </View>
      ))}

      <Text style={styles.label}>Add a task</Text>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder="Enter a task"
        placeholderTextColor={PH}
        maxLength={200}
        onSubmitEditing={add}
      />
      <View style={styles.chipRow}>
        {cats.map((c) => (
          <TouchableOpacity key={c} style={[styles.chip, cat === c && styles.chipOn]} onPress={() => setCat(c)}>
            <Text style={[styles.chipText, cat === c && styles.chipTextOn]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity style={[styles.btn, busy && styles.dim]} disabled={busy} onPress={add}>
        <Text style={styles.btnText}>+ Add Task</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { fontSize: 16, fontWeight: 'bold', color: COLORS.plum },
  count: { fontSize: 12, color: COLORS.gray, fontWeight: '600' },
  bar: { height: 6, backgroundColor: COLORS.soft, borderRadius: 3, overflow: 'hidden', marginBottom: 8 },
  fill: { height: 6, backgroundColor: '#3A8F5C', borderRadius: 3 },
  faint: { fontSize: 12, color: COLORS.gray },
  error: { fontSize: 13, color: '#B04A4A', marginBottom: 4 },
  link: { fontSize: 13, color: COLORS.rose, fontWeight: 'bold' },
  emptyBox: { gap: 8, alignItems: 'flex-start', paddingVertical: 4 },

  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#F3E9EE' },
  rowDone: { opacity: 0.75 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  box: { fontSize: 20, color: COLORS.rose, lineHeight: 22 },
  task: { fontSize: 14, color: COLORS.plum, fontWeight: '600', lineHeight: 19 },
  taskDone: { textDecorationLine: 'line-through', color: COLORS.gray },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 2 },
  tag: { fontSize: 10, fontWeight: 'bold', color: COLORS.blush, textTransform: 'uppercase' },
  remove: { fontSize: 12, color: COLORS.gray, paddingTop: 3 },

  label: { fontSize: 12, fontWeight: '700', color: COLORS.plum, marginTop: 12, marginBottom: 4 },
  input: { backgroundColor: COLORS.soft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, color: COLORS.plum, marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 12, backgroundColor: COLORS.soft },
  chipOn: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipTextOn: { color: COLORS.white },
  btn: { backgroundColor: COLORS.rose, borderRadius: 9, paddingVertical: 9, alignItems: 'center' },
  btnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  btnAlt: { backgroundColor: COLORS.soft, borderRadius: 9, paddingVertical: 9, paddingHorizontal: 16 },
  btnAltText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 13 },
  dim: { opacity: 0.5 },
});