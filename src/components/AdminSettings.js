import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import { useCatalog } from '../CatalogContext';
import { useResponsive, colWidth } from '../useResponsive';
import { setUserRole } from '../teamApi';
import { saveTemplate, setTemplateActive } from '../tasksApi';

const PH = '#C4C4C4';
const ROLE_ORDER = { Admin: 0, Staff: 1, Client: 2 };
const DEFAULT_GROUPS = ['General', 'Venue', 'Decor', 'Sizing', 'Program', 'Payments'];

export default function AdminSettings({ user, team = [], templates = [], onChanged, onReloadTemplates }) {
  const { isDesktop } = useResponsive();
  const { categories } = useCatalog();
  const width = colWidth(isDesktop ? 2 : 1);

  const [tab, setTab] = useState('TEAM');
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [confirmId, setConfirmId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(null);

  // ---------------- Team ----------------
  const q = search.trim().toLowerCase();
  const people = team
    .filter((p) => filter === 'ALL' || (filter === 'STAFF' ? p.role !== 'Client' : p.role === 'Client'))
    .filter((p) => !q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q))
    .sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.name.localeCompare(b.name));
  const shown = people.slice(0, 60);
  const staffCount = team.filter((p) => p.role === 'Staff').length;
  const clientCount = team.filter((p) => p.role === 'Client').length;

  const changeRole = async (p) => {
    const next = p.role === 'Staff' ? 'Client' : 'Staff';
    if (confirmId !== p.id) {
      setConfirmId(p.id);
      return;
    }
    if (busy) return;
    setBusy(true);
    const { error } = await setUserRole(p.id, next);
    setBusy(false);
    setConfirmId(null);
    if (error) return showAlert('Could not change the role', error.message || 'Please try again.');
    if (onChanged) await onChanged();
    showAlert(
      'Role updated',
      next === 'Staff'
        ? `${p.name} is now staff and can be assigned as a coordinator.`
        : `${p.name} is now a client. Their open bookings were unassigned.`
    );
  };

  // ---------------- Checklist template ----------------
  const catName = (id) => (categories.find((c) => c.id === id) || {}).name || 'Unknown category';
  const groupChoices = Array.from(new Set([...DEFAULT_GROUPS, ...templates.map((t) => t.category)]));
  const activeCats = categories.filter((c) => c.isActive);

  const startForm = (t) =>
    setForm(
      t
        ? { id: t.id, task: t.task, category: t.category, categoryId: t.categoryId }
        : { id: null, task: '', category: 'General', categoryId: null }
    );

  const saveForm = async () => {
    if (busy) return;
    const task = form.task.trim();
    const category = form.category.trim() || 'General';
    if (!task) return showAlert('Check the form', 'Please enter the task.');
    if (task.length > 200) return showAlert('Check the form', 'Please keep the task under 200 characters.');
    if (category.length > 40) return showAlert('Check the form', 'Please keep the group name under 40 characters.');
    const sort = templates.reduce((m, t) => Math.max(m, t.sort), 0) + 10;

    setBusy(true);
    const { error } = await saveTemplate({ task, category, categoryId: form.categoryId, sort }, form.id);
    setBusy(false);
    if (error) return showAlert('Could not save', error.message || 'Please try again.');
    setForm(null);
    await onReloadTemplates();
    showAlert('Saved', 'The default checklist is updated. It applies to bookings confirmed from now on.');
  };

  const toggleTemplate = async (t) => {
    if (busy) return;
    setBusy(true);
    const { error } = await setTemplateActive(t.id, !t.active);
    setBusy(false);
    if (error) return showAlert('Update failed', 'Please try again.');
    await onReloadTemplates();
  };

  return (
    <View>
      <View style={styles.tabs}>
        {[
          ['TEAM', 'Team'],
          ['TEMPLATE', 'Checklist Template'],
        ].map(([key, label]) => (
          <TouchableOpacity key={key} style={[styles.tab, tab === key && styles.tabOn]} onPress={() => setTab(key)}>
            <Text style={[styles.tabText, tab === key && styles.tabTextOn]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ---------- TEAM ---------- */}
      {tab === 'TEAM' && (
        <View>
          <Text style={styles.note}>
            People appear here after they sign up. Make someone Staff to let them be assigned as a coordinator. Admin
            accounts can only be created in the database.
          </Text>
          <Text style={styles.count}>
            {staffCount} staff · {clientCount} client{clientCount === 1 ? '' : 's'}
          </Text>

          <TextInput
            style={styles.input}
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name or email"
            placeholderTextColor={PH}
            autoCapitalize="none"
          />
          <View style={styles.chipRow}>
            {[
              ['ALL', 'Everyone'],
              ['STAFF', 'Staff & admins'],
              ['CLIENT', 'Clients'],
            ].map(([key, label]) => (
              <TouchableOpacity key={key} style={[styles.chip, filter === key && styles.chipOn]} onPress={() => setFilter(key)}>
                <Text style={[styles.chipText, filter === key && styles.chipTextOn]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {shown.length === 0 ? <Text style={styles.empty}>No one matches.</Text> : null}
          <View style={styles.grid}>
            {shown.map((p) => {
              const self = p.id === user.id;
              const canChange = !self && p.role !== 'Admin';
              const confirming = confirmId === p.id;
              return (
                <View key={p.id} style={[styles.person, { width }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.personName}>
                      {p.name}
                      {self ? ' (you)' : ''}
                    </Text>
                    <Text style={styles.personMeta}>{p.email}</Text>
                  </View>
                  <Text style={[styles.role, p.role === 'Staff' && styles.roleStaff, p.role === 'Admin' && styles.roleAdmin]}>
                    {p.role}
                  </Text>
                  {canChange ? (
                    <TouchableOpacity
                      style={[styles.small, confirming && styles.smallConfirm, busy && styles.dim]}
                      disabled={busy}
                      onPress={() => changeRole(p)}
                    >
                      <Text style={[styles.smallText, confirming && styles.smallTextOn]}>
                        {confirming ? 'Tap again to confirm' : p.role === 'Staff' ? 'Make Client' : 'Make Staff'}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              );
            })}
          </View>
          {people.length > shown.length ? (
            <Text style={styles.empty}>Showing the first {shown.length} of {people.length}. Use the search to narrow it down.</Text>
          ) : null}
        </View>
      )}

      {/* ---------- CHECKLIST TEMPLATE ---------- */}
      {tab === 'TEMPLATE' && !form && (
        <View>
          <Text style={styles.note}>
            These tasks are added to a booking's checklist when it is confirmed. Changes only affect bookings confirmed
            after you save. Hiding a task does not remove it from bookings that already have it.
          </Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => startForm(null)}>
            <Text style={styles.addBtnText}>+ New Default Task</Text>
          </TouchableOpacity>
          {templates.length === 0 ? <Text style={styles.empty}>No default tasks yet.</Text> : null}
          <View style={styles.grid}>
            {templates.map((t) => (
              <View key={t.id} style={[styles.person, { width }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.personName, !t.active && styles.struck]}>{t.task}</Text>
                  <Text style={styles.personMeta}>
                    {t.category} · {t.categoryId ? catName(t.categoryId) : 'All event types'}
                    {!t.active ? ' · Hidden' : ''}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => startForm(t)}>
                  <Text style={styles.link}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity disabled={busy} onPress={() => toggleTemplate(t)}>
                  <Text style={[styles.link, styles.linkMuted]}>{t.active ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      )}

      {tab === 'TEMPLATE' && form && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{form.id ? 'Edit Default Task' : 'New Default Task'}</Text>

          <Text style={styles.label}>Task</Text>
          <TextInput
            style={styles.input}
            value={form.task}
            onChangeText={(t) => setForm({ ...form, task: t })}
            placeholder="Enter the task"
            placeholderTextColor={PH}
            maxLength={200}
          />

          <Text style={styles.label}>Group (pick one or type a new one)</Text>
          <View style={styles.chipRow}>
            {groupChoices.map((g) => (
              <TouchableOpacity key={g} style={[styles.chip, form.category === g && styles.chipOn]} onPress={() => setForm({ ...form, category: g })}>
                <Text style={[styles.chipText, form.category === g && styles.chipTextOn]}>{g}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.input}
            value={form.category}
            onChangeText={(t) => setForm({ ...form, category: t })}
            placeholder="Group"
            placeholderTextColor={PH}
            maxLength={40}
          />

          <Text style={styles.label}>Applies to</Text>
          <View style={styles.chipRow}>
            <TouchableOpacity style={[styles.chip, form.categoryId === null && styles.chipOn]} onPress={() => setForm({ ...form, categoryId: null })}>
              <Text style={[styles.chipText, form.categoryId === null && styles.chipTextOn]}>All event types</Text>
            </TouchableOpacity>
            {activeCats.map((c) => (
              <TouchableOpacity key={c.id} style={[styles.chip, form.categoryId === c.id && styles.chipOn]} onPress={() => setForm({ ...form, categoryId: c.id })}>
                <Text style={[styles.chipText, form.categoryId === c.id && styles.chipTextOn]}>
                  {c.icon} {c.name.replace(' Packages', '')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.btn, busy && styles.dim]} disabled={busy} onPress={saveForm}>
              <Text style={styles.btnText}>{busy ? 'Saving...' : 'Save'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnAlt} onPress={() => setForm(null)}>
              <Text style={styles.btnAltText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: COLORS.soft, borderRadius: 12, padding: 3, marginBottom: 10, alignSelf: 'flex-start', flexWrap: 'wrap' },
  tab: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 9 },
  tabOn: { backgroundColor: COLORS.rose },
  tabText: { fontSize: 13, fontWeight: 'bold', color: COLORS.plum },
  tabTextOn: { color: COLORS.white },

  note: { backgroundColor: COLORS.soft, color: COLORS.plum, fontSize: 12, lineHeight: 17, padding: 10, borderRadius: 10, marginBottom: 10, overflow: 'hidden' },
  count: { fontSize: 12, color: COLORS.gray, fontWeight: '600', marginBottom: 8 },
  empty: { fontSize: 13, color: COLORS.gray, fontStyle: 'italic', paddingVertical: 6 },

  input: { backgroundColor: COLORS.soft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, color: COLORS.plum, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 12, backgroundColor: COLORS.soft },
  chipOn: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipTextOn: { color: COLORS.white },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.white, borderRadius: 10, borderWidth: 1, borderColor: COLORS.soft, paddingHorizontal: 10, paddingVertical: 8 },
  personName: { fontSize: 14, fontWeight: '700', color: COLORS.plum },
  personMeta: { fontSize: 12, color: COLORS.gray, marginTop: 1 },
  struck: { color: COLORS.gray, textDecorationLine: 'line-through' },
  role: { fontSize: 11, fontWeight: 'bold', color: COLORS.gray, backgroundColor: COLORS.soft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  roleStaff: { backgroundColor: '#E6F3EA', color: '#2F7A4D' },
  roleAdmin: { backgroundColor: '#FFE9B0', color: '#7A5A10' },
  small: { backgroundColor: COLORS.soft, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 6 },
  smallConfirm: { backgroundColor: COLORS.rose },
  smallText: { fontSize: 12, fontWeight: 'bold', color: COLORS.rose },
  smallTextOn: { color: COLORS.white },

  link: { fontSize: 13, color: COLORS.rose, fontWeight: 'bold' },
  linkMuted: { color: COLORS.gray },

  addBtn: { backgroundColor: COLORS.white, borderWidth: 2, borderColor: COLORS.rose, borderStyle: 'dashed', borderRadius: 12, paddingVertical: 9, alignItems: 'center', marginBottom: 10 },
  addBtnText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 14 },
  formCard: { backgroundColor: COLORS.white, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.rose },
  formTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.plum, marginBottom: 4, marginTop: 6 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  btn: { backgroundColor: COLORS.rose, borderRadius: 9, paddingVertical: 9, paddingHorizontal: 22 },
  btnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  btnAlt: { backgroundColor: COLORS.soft, borderRadius: 9, paddingVertical: 9, paddingHorizontal: 18 },
  btnAltText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 13 },
  dim: { opacity: 0.5 },
});