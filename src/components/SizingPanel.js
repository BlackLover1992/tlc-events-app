import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import { useResponsive } from '../useResponsive';
import { fetchPartyMembers, savePartyMember, deletePartyMember } from '../partyApi';
import { SIZING, getRules, getGroups, memberRule, summarizeExtras } from '../partyRules';

const MEASURE_FIELDS = [
  { key: 'height', label: 'Height' },
  { key: 'chest', label: 'Chest / Bust' },
  { key: 'waist', label: 'Waist' },
  { key: 'hips', label: 'Hips' },
  { key: 'shoulder', label: 'Shoulder' },
  { key: 'sleeve', label: 'Sleeve' },
  { key: 'length', label: 'Inseam / Gown length' },
];

const MODE_OPTIONS = [
  { value: SIZING.STAFF, label: 'Staff enters measurements' },
  { value: SIZING.CLIENT, label: 'Client fills in measurements' },
  { value: SIZING.SETTLED, label: 'Settled (client view-only)' },
];

const STAFF_HELP = {
  [SIZING.STAFF]: 'The client can add names and roles only. Only TLC staff and admin enter measurements.',
  [SIZING.CLIENT]: 'The client can now fill in measurements. Switch to Settled once they are final.',
  [SIZING.SETTLED]: 'Measurements are final. The client can only view. Only staff and admin can edit.',
};

const CLIENT_HELP = {
  [SIZING.STAFF]:
    'Add the names of your party under each tab. TLC staff will take care of the measurements, and may open them for you to fill in.',
  [SIZING.CLIENT]:
    'TLC has opened measurements for you. Please fill them in (inches). Once TLC marks sizing as settled, only TLC can make changes.',
  [SIZING.SETTLED]:
    'Sizing is settled. You can still view everything, but only TLC staff can make changes now.',
};

const PLACEHOLDER = '#C4C4C4';
const str = (v) => (v === null || v === undefined ? '' : String(v));

const emptyForm = {
  id: null,
  ruleLabel: null,
  role: '',
  name: '',
  height: '',
  chest: '',
  waist: '',
  hips: '',
  shoulder: '',
  sleeve: '',
  length: '',
  notes: '',
};

const toForm = (m, ruleLabel) => ({
  id: m.id,
  ruleLabel,
  role: m.role || '',
  name: m.name,
  height: str(m.height),
  chest: str(m.chest),
  waist: str(m.waist),
  hips: str(m.hips),
  shoulder: str(m.shoulder),
  sleeve: str(m.sleeve),
  length: str(m.length),
  notes: m.notes || '',
});

const hasMeasure = (m) =>
  MEASURE_FIELDS.some((f) => m[f.key] !== null && m[f.key] !== undefined) || !!m.notes;

const measureSummary = (m) => {
  const parts = MEASURE_FIELDS.filter((f) => m[f.key] !== null && m[f.key] !== undefined).map(
    (f) => `${f.label} ${m[f.key]}`
  );
  return parts.length ? `${parts.join(' · ')} (in)` : '';
};

const validate = (f, withMeasure) => {
  if (!f.name.trim()) return 'Please enter the name of the person.';
  if (!f.role) return 'Please choose a role.';
  if (withMeasure) {
    for (const field of MEASURE_FIELDS) {
      const v = f[field.key];
      if (v === '') continue;
      const n = Number(v);
      if (Number.isNaN(n) || n <= 0 || n > 120) {
        return `${field.label} must be a number between 1 and 120 (inches).`;
      }
    }
  }
  return null;
};

export default function SizingPanel({ booking, viewerRole = 'Client', onUpdateBooking }) {
  const { isWide } = useResponsive();
  const isStaffSide = viewerRole === 'Admin' || viewerRole === 'Staff';
  const mode = booking.sizingStatus || SIZING.STAFF;

  const clientActive = booking.status === 'Confirmed' || booking.status === 'In Preparation';
  const staffActive = clientActive || booking.status === 'Completed';
  const canView = staffActive;
  const canEditNames = isStaffSide ? staffActive : clientActive && mode !== SIZING.SETTLED;
  const canEditMeasure = isStaffSide ? staffActive : clientActive && mode === SIZING.CLIENT;

  const rules = getRules(booking);
  const groups = getGroups(rules);

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [agree, setAgree] = useState(false);
  const [modeBusy, setModeBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { members: list, error } = await fetchPartyMembers(booking.dbId);
    setLoading(false);
    if (error) {
      setLoadError(true);
      return;
    }
    setLoadError(false);
    setMembers(list);
  }, [booking.dbId]);

  useEffect(() => {
    if (canView) load();
  }, [canView, load]);

  // People whose role is not in this package's list (for example older test entries)
  const knownRoles = new Set();
  rules.forEach((r) => r.roles.forEach((x) => knownRoles.add(x)));
  const strays = members.filter((m) => !knownRoles.has(m.role));

  const tabs = [...groups, ...(strays.length ? ['Other'] : [])];
  const activeTab = tabs.includes(tab) ? tab : tabs[0];

  const extras = summarizeExtras(rules, members);
  const extraText = extras.list.map((e) => `${e.role} ×${e.count}`).join(', ');

  const peopleOf = (r, ignoreId) =>
    members.filter((m) => r.roles.includes(m.role) && m.id !== ignoreId);

  const groupCount = (g) => {
    if (g === 'Other') return { have: strays.length, need: 0 };
    let have = 0;
    let need = 0;
    rules
      .filter((r) => r.group === g)
      .forEach((r) => {
        have += Math.min(peopleOf(r).length, r.included);
        need += r.included;
      });
    return { have, need };
  };

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const openAdd = (r) => {
    setConfirmDeleteId(null);
    setAgree(false);
    setForm({
      ...emptyForm,
      ruleLabel: r.label,
      role: r.variants ? r.variants[0].role : r.roles[0],
    });
  };

  const openEdit = (m, r) => {
    setConfirmDeleteId(null);
    setAgree(false);
    setForm(toForm(m, r ? r.label : null));
  };

  const formRule = form ? rules.find((r) => r.label === form.ruleLabel) : null;
  const formUsed = formRule ? peopleOf(formRule, form.id).length : 0;
  const wouldBeExtra = !!formRule && formRule.max > formRule.included && formUsed >= formRule.included;
  const needsAgree = wouldBeExtra && !form.id && !isStaffSide;

  const handleSave = async () => {
    if (saving) return;
    const problem = validate(form, canEditMeasure);
    if (problem) {
      showAlert('Check the form', problem);
      return;
    }
    if (formRule && !form.id && formUsed >= formRule.max) {
      showAlert('Role is full', `This package has no more spots for ${formRule.title}.`);
      return;
    }
    if (needsAgree && !agree) {
      showAlert('Additional fee', 'Please tick the box to confirm the additional fee for this person.');
      return;
    }
    setSaving(true);
    const { error } = await savePartyMember(booking.dbId, form, canEditMeasure);
    setSaving(false);
    if (error) {
      showAlert('Could not save', error.message || 'Please try again.');
      return;
    }
    setForm(null);
    await load();
  };

  const canRemove = (m) => canEditNames && (isStaffSide || mode === SIZING.CLIENT || !hasMeasure(m));

  const handleDelete = async (m) => {
    const { error } = await deletePartyMember(m.id);
    setConfirmDeleteId(null);
    if (error) {
      showAlert('Could not remove', error.message || 'Please try again.');
      return;
    }
    await load();
  };

  const changeMode = async (value) => {
    if (value === mode || modeBusy || !onUpdateBooking) return;
    setModeBusy(true);
    const { error } = await onUpdateBooking(booking.dbId, { sizingStatus: value });
    setModeBusy(false);
    if (error) {
      showAlert('Update failed', 'The change could not be saved. Please try again.');
      return;
    }
    showAlert(
      'Sizing updated',
      value === SIZING.CLIENT
        ? 'The client can now fill in measurements.'
        : value === SIZING.SETTLED
        ? 'Sizing is settled. The client can now only view it.'
        : 'Only staff and admin enter measurements now.'
    );
  };

  const renderMember = (m, r) => {
    const isExtra = extras.ids.has(m.id);
    const confirming = confirmDeleteId === m.id;
    const summary = measureSummary(m);
    const roleNote = !r || m.role !== r.label ? m.role : '';
    return (
      <View key={m.id} style={styles.mRow}>
        <View style={styles.mMain}>
          <View style={styles.mTop}>
            <Text style={styles.mName}>{m.name}</Text>
            {isExtra ? <Text style={styles.extraTag}>Extra</Text> : null}
            {roleNote ? <Text style={styles.roleTag}>{roleNote}</Text> : null}
          </View>
          {summary ? (
            <Text style={styles.mMeta}>{summary}</Text>
          ) : (
            <Text style={styles.mFaint}>
              {isStaffSide || mode === SIZING.CLIENT ? 'No measurements yet' : 'Measurements by TLC'}
            </Text>
          )}
          {m.notes ? <Text style={styles.mNotes}>Notes: {m.notes}</Text> : null}
        </View>
        {canEditNames && (
          <View style={styles.mActions}>
            <TouchableOpacity onPress={() => openEdit(m, r)}>
              <Text style={styles.link}>Edit</Text>
            </TouchableOpacity>
            {canRemove(m) ? (
              <TouchableOpacity onPress={() => (confirming ? handleDelete(m) : setConfirmDeleteId(m.id))}>
                <Text style={[styles.link, styles.linkDanger]}>{confirming ? 'Tap again' : 'Remove'}</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.mFaint}>Ask TLC</Text>
            )}
          </View>
        )}
      </View>
    );
  };

  const notViewText =
    booking.status === 'Cancelled'
      ? 'This booking was cancelled, so sizing is not available.'
      : isStaffSide
      ? 'Sizing opens once this booking is confirmed.'
      : '🔒 Sizing & Measurements unlock once TLC confirms your booking.';

  const tabRules = rules.filter((r) => r.group === activeTab);
  let lastSection = null;

  return (
    <View>
      <Text style={styles.sectionTitle}>Sizing & Measurements</Text>

      {!canView && (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>{notViewText}</Text>
        </View>
      )}

      {canView && (
        <View>
          {isStaffSide ? (
            <View style={styles.modeBox}>
              <Text style={styles.modeTitle}>Who fills in the measurements?</Text>
              <View style={styles.chipRow}>
                {MODE_OPTIONS.map((o) => (
                  <TouchableOpacity
                    key={o.value}
                    style={[styles.chip, mode === o.value && styles.chipActive, modeBusy && styles.dim]}
                    disabled={modeBusy}
                    onPress={() => changeMode(o.value)}
                  >
                    <Text style={[styles.chipText, mode === o.value && styles.chipTextActive]}>{o.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.help}>{STAFF_HELP[mode]}</Text>
            </View>
          ) : (
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>{CLIENT_HELP[mode]}</Text>
            </View>
          )}

          {extras.total > 0 && (
            <View style={styles.extraBox}>
              <Text style={styles.extraText}>
                {isStaffSide
                  ? `Additional attendants (fee applies): ${extraText}. ${
                      viewerRole === 'Admin'
                        ? 'Set the fee under Add-on charges on this booking.'
                        : 'The admin sets the fee under Add-on charges.'
                    }`
                  : `Additional attendants: ${extraText}. An additional fee applies, which TLC will add to your booking.`}
              </Text>
            </View>
          )}

          {loading && <Text style={styles.help}>Loading...</Text>}

          {loadError && (
            <View style={{ marginBottom: 8 }}>
              <Text style={styles.errorText}>Could not load sizing details.</Text>
              <TouchableOpacity onPress={load}>
                <Text style={styles.link}>Try again</Text>
              </TouchableOpacity>
            </View>
          )}

          {tabs.length > 1 && (
            <View style={styles.tabs}>
              {tabs.map((g) => {
                const c = groupCount(g);
                const on = g === activeTab;
                return (
                  <TouchableOpacity
                    key={g}
                    style={[styles.tab, on && styles.tabOn]}
                    onPress={() => {
                      setTab(g);
                      setForm(null);
                      setConfirmDeleteId(null);
                    }}
                  >
                    <Text style={[styles.tabText, on && styles.tabTextOn]}>
                      {g}
                      {c.need ? ` ${c.have}/${c.need}` : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {form && (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>
                {form.id ? 'Edit' : 'Add'} {formRule ? formRule.title : 'Party Member'}
              </Text>

              <Text style={styles.label}>Full name</Text>
              <TextInput
                style={styles.input}
                value={form.name}
                onChangeText={(v) => setField('name', v)}
                placeholder="Enter the person's full name"
                placeholderTextColor={PLACEHOLDER}
              />

              {formRule && formRule.variants ? (
                <View>
                  <Text style={styles.label}>Role</Text>
                  <View style={styles.chipRow}>
                    {formRule.variants.map((v) => (
                      <TouchableOpacity
                        key={v.role}
                        style={[styles.chip, form.role === v.role && styles.chipActive]}
                        onPress={() => setField('role', v.role)}
                      >
                        <Text style={[styles.chipText, form.role === v.role && styles.chipTextActive]}>{v.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : null}

              {!formRule ? (
                <View>
                  <Text style={styles.label}>Role</Text>
                  <View style={styles.chipRow}>
                    {rules.map((r) => (
                      <TouchableOpacity
                        key={r.label}
                        style={[styles.chip, form.role === r.roles[0] && styles.chipActive]}
                        onPress={() => setField('role', r.roles[0])}
                      >
                        <Text style={[styles.chipText, form.role === r.roles[0] && styles.chipTextActive]}>{r.title}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : null}

              {needsAgree && (
                <TouchableOpacity style={styles.agreeBox} onPress={() => setAgree((a) => !a)} activeOpacity={0.8}>
                  <Text style={styles.agreeCheck}>{agree ? '☑' : '☐'}</Text>
                  <Text style={styles.agreeText}>
                    This is an additional {formRule.title}. An additional fee applies, which TLC will add to your
                    booking. I understand.
                  </Text>
                </TouchableOpacity>
              )}

              {wouldBeExtra && isStaffSide && (
                <View style={styles.extraBox}>
                  <Text style={styles.extraText}>
                    This counts as an additional {formRule.title} (additional fee applies).
                  </Text>
                </View>
              )}

              {canEditMeasure ? (
                <View>
                  <Text style={styles.label}>Measurements (inches)</Text>
                  <View style={styles.measureGrid}>
                    {MEASURE_FIELDS.map((f) => (
                      <View key={f.key} style={{ width: isWide ? '31.5%' : '48%' }}>
                        <Text style={styles.measureLabel}>{f.label}</Text>
                        <TextInput
                          style={styles.input}
                          keyboardType="decimal-pad"
                          value={form[f.key]}
                          onChangeText={(v) => setField(f.key, v.replace(/[^0-9.]/g, ''))}
                          placeholder="0"
                          placeholderTextColor={PLACEHOLDER}
                        />
                      </View>
                    ))}
                  </View>
                  <Text style={styles.label}>Notes (optional)</Text>
                  <TextInput
                    style={[styles.input, { height: 56, textAlignVertical: 'top' }]}
                    multiline
                    value={form.notes}
                    onChangeText={(v) => setField('notes', v)}
                    placeholder="Preferred fit, special requests, etc."
                    placeholderTextColor={PLACEHOLDER}
                  />
                </View>
              ) : (
                <Text style={styles.help}>Measurements will be taken and entered by TLC staff.</Text>
              )}

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.btn, (saving || (needsAgree && !agree)) && { opacity: 0.6 }]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  <Text style={styles.btnText}>{saving ? 'Saving...' : 'Save'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setForm(null)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {!loading && !loadError && activeTab !== 'Other' &&
            tabRules.map((r) => {
              const people = peopleOf(r);
              const full = people.length >= r.max;
              const showSection = r.section && r.section !== lastSection;
              lastSection = r.section || null;
              return (
                <View key={r.label}>
                  {showSection ? <Text style={styles.section}>{r.section}</Text> : null}
                  <View style={styles.secHead}>
                    <Text style={styles.secTitle}>{r.title}</Text>
                    <Text style={styles.secCount}>
                      {people.length}/{r.included}
                      {people.length > r.included ? ` (+${people.length - r.included})` : ''}
                    </Text>
                    {r.max > r.included ? <Text style={styles.secHint}>extras at a fee</Text> : null}
                    <View style={{ flex: 1 }} />
                    {canEditNames && !full && !form && (
                      <TouchableOpacity style={styles.addChip} onPress={() => openAdd(r)}>
                        <Text style={styles.addChipText}>+ Add</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  {people.length === 0 ? <Text style={styles.empty}>None added yet</Text> : people.map((m) => renderMember(m, r))}
                </View>
              );
            })}

          {activeTab === 'Other' && strays.map((m) => renderMember(m, memberRule(rules, m.role)))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  help: { fontSize: 12, color: COLORS.gray, lineHeight: 17, marginBottom: 6 },
  errorText: { fontSize: 13, color: '#B04A4A', marginBottom: 4 },
  link: { fontSize: 13, color: COLORS.rose, fontWeight: 'bold' },
  linkDanger: { color: COLORS.plum },
  notice: { backgroundColor: COLORS.soft, borderRadius: 10, padding: 12 },
  noticeText: { fontSize: 13, color: COLORS.plum, lineHeight: 19 },

  modeBox: { backgroundColor: COLORS.soft, borderRadius: 10, padding: 10, marginBottom: 8 },
  modeTitle: { fontSize: 12, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  infoBox: { backgroundColor: COLORS.soft, borderRadius: 10, padding: 10, marginBottom: 8 },
  infoText: { fontSize: 12, color: COLORS.plum, lineHeight: 17 },
  extraBox: { backgroundColor: '#FFF4DB', borderRadius: 8, padding: 10, marginBottom: 8 },
  extraText: { fontSize: 12, color: '#7A5A10', lineHeight: 17 },

  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 14, backgroundColor: COLORS.soft },
  tabOn: { backgroundColor: COLORS.rose },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.plum },
  tabTextOn: { color: COLORS.white },

  section: { fontSize: 11, fontWeight: 'bold', color: COLORS.blush, textTransform: 'uppercase', marginTop: 8, marginBottom: 2 },
  secHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, marginBottom: 4, paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: COLORS.soft },
  secTitle: { fontSize: 14, fontWeight: 'bold', color: COLORS.plum },
  secCount: { fontSize: 12, color: COLORS.gray, fontWeight: '600' },
  secHint: { fontSize: 11, color: '#7A5A10' },
  addChip: { backgroundColor: COLORS.soft, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  addChipText: { fontSize: 12, fontWeight: 'bold', color: COLORS.rose },
  empty: { fontSize: 12, color: COLORS.gray, fontStyle: 'italic', paddingVertical: 2 },

  mRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: '#F3E9EE' },
  mMain: { flex: 1 },
  mTop: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  mName: { fontSize: 14, fontWeight: '700', color: COLORS.plum },
  mMeta: { fontSize: 12, color: COLORS.gray, marginTop: 1, lineHeight: 16 },
  mFaint: { fontSize: 11, color: COLORS.gray, marginTop: 1 },
  mNotes: { fontSize: 12, color: COLORS.plum, fontStyle: 'italic', marginTop: 1 },
  mActions: { alignItems: 'flex-end', gap: 3 },
  roleTag: { backgroundColor: COLORS.soft, color: COLORS.rose, fontSize: 10, fontWeight: 'bold', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 7, overflow: 'hidden' },
  extraTag: { backgroundColor: '#FFF4DB', color: '#7A5A10', fontSize: 10, fontWeight: 'bold', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 7, overflow: 'hidden' },

  formCard: { backgroundColor: 'white', borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: COLORS.rose },
  formTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.plum, marginBottom: 4, marginTop: 4 },
  input: { backgroundColor: COLORS.soft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, fontSize: 14, color: COLORS.plum, marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: COLORS.soft },
  chipActive: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipTextActive: { color: 'white' },
  dim: { opacity: 0.5 },
  agreeBox: { flexDirection: 'row', gap: 8, backgroundColor: '#FFF4DB', borderRadius: 8, padding: 10, marginBottom: 8, alignItems: 'flex-start' },
  agreeCheck: { fontSize: 18, color: '#7A5A10', lineHeight: 20 },
  agreeText: { flex: 1, fontSize: 12, color: '#7A5A10', lineHeight: 17 },
  measureGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  measureLabel: { fontSize: 11, color: COLORS.gray, marginBottom: 2 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  btn: { backgroundColor: COLORS.rose, borderRadius: 9, paddingVertical: 9, paddingHorizontal: 24 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 14 },
  cancelBtn: { borderRadius: 9, paddingVertical: 9, paddingHorizontal: 18, backgroundColor: COLORS.soft },
  cancelText: { color: COLORS.plum, fontWeight: 'bold', fontSize: 14 },
});