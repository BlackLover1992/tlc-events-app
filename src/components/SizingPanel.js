import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import { fetchPartyMembers, savePartyMember, deletePartyMember } from '../partyApi';
import { SIZING, getRules, summarizeExtras } from '../partyRules';

const MEASURE_FIELDS = [
  { key: 'height', label: 'Height' },
  { key: 'chest', label: 'Chest / Bust' },
  { key: 'waist', label: 'Waist' },
  { key: 'hips', label: 'Hips' },
  { key: 'shoulder', label: 'Shoulder width' },
  { key: 'sleeve', label: 'Sleeve length' },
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
    'Add the names and roles of your party. TLC staff will take care of the measurements, and may open them for you to fill in.',
  [SIZING.CLIENT]:
    'TLC has opened measurements for you. Please fill them in (inches). Once TLC marks sizing as settled, only TLC can make changes.',
  [SIZING.SETTLED]:
    'Sizing is settled. You can still view everything, but only TLC staff can make changes now.',
};

const PLACEHOLDER = '#C4C4C4';

const str = (v) => (v === null || v === undefined ? '' : String(v));

const emptyForm = {
  id: null,
  originalRole: '',
  name: '',
  role: '',
  height: '',
  chest: '',
  waist: '',
  hips: '',
  shoulder: '',
  sleeve: '',
  length: '',
  notes: '',
};

const toForm = (m) => ({
  id: m.id,
  originalRole: m.role || '',
  name: m.name,
  role: m.role || '',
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

function Detail({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function SizingPanel({ booking, viewerRole = 'Client', onUpdateBooking }) {
  const isStaffSide = viewerRole === 'Admin' || viewerRole === 'Staff';
  const mode = booking.sizingStatus || SIZING.STAFF;

  const clientActive = booking.status === 'Confirmed' || booking.status === 'In Preparation';
  const staffActive = clientActive || booking.status === 'Completed';
  const canView = staffActive;
  const canEditNames = isStaffSide ? staffActive : clientActive && mode !== SIZING.SETTLED;
  const canEditMeasure = isStaffSide ? staffActive : clientActive && mode === SIZING.CLIENT;

  const rules = getRules(booking);

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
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

  const extras = summarizeExtras(rules, members);
  const extraText = extras.list.map((e) => `${e.role} ×${e.count}`).join(', ');

  const usedBy = (role, ignoreId) =>
    members.filter((m) => m.role === role && m.id !== ignoreId).length;

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const pickRole = (role) => {
    setForm((f) => ({ ...f, role }));
    setAgree(false);
  };

  const openForm = (f) => {
    setConfirmDeleteId(null);
    setAgree(false);
    setForm(f);
  };

  // What the form is about to save
  const selRule = form ? rules.find((rl) => rl.role === form.role) : null;
  const selUsed = selRule ? usedBy(selRule.role, form.id) : 0;
  const wouldBeExtra = !!selRule && selRule.max > selRule.included && selUsed >= selRule.included;
  const roleChanged = form ? !form.id || form.originalRole !== form.role : false;
  const needsAgree = wouldBeExtra && roleChanged && !isStaffSide;

  const roleOptions = form
    ? [
        ...rules.map((rl) => {
          const used = usedBy(rl.role, form.id);
          const full = used >= rl.max;
          const extra = rl.max > rl.included && used >= rl.included && !full;
          return {
            role: rl.role,
            disabled: full,
            sub: full ? 'Full' : extra ? 'Extra fee' : `${rl.included - used} left`,
          };
        }),
        ...(form.role && !rules.some((rl) => rl.role === form.role)
          ? [{ role: form.role, disabled: false, sub: 'Current' }]
          : []),
      ]
    : [];

  const handleSave = async () => {
    if (saving) return;
    const problem = validate(form, canEditMeasure);
    if (problem) {
      showAlert('Check the form', problem);
      return;
    }
    if (selRule && selUsed >= selRule.max) {
      showAlert('Role is full', `This package has no more spots for ${selRule.role}.`);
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

  const notViewText =
    booking.status === 'Cancelled'
      ? 'This booking was cancelled, so sizing is not available.'
      : isStaffSide
      ? 'Sizing opens once this booking is confirmed.'
      : '🔒 Sizing & Measurements unlock once TLC confirms your booking.';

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
                    style={[styles.chip, mode === o.value && styles.chipActive, modeBusy && styles.chipDisabled]}
                    disabled={modeBusy}
                    onPress={() => changeMode(o.value)}
                  >
                    <Text style={[styles.chipText, mode === o.value && styles.chipTextActive]}>{o.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.helperTight}>{STAFF_HELP[mode]}</Text>
            </View>
          ) : (
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>{CLIENT_HELP[mode]}</Text>
            </View>
          )}

          <Text style={styles.label}>Roles included in this package</Text>
          <View style={styles.pillRow}>
            {rules.map((rl) => {
              const used = members.filter((m) => m.role === rl.role).length;
              const done = used >= rl.included;
              return (
                <View key={rl.role} style={[styles.pill, done && styles.pillDone]}>
                  <Text style={[styles.pillText, done && styles.pillTextDone]}>
                    {done ? '✓ ' : ''}
                    {rl.role} {used}/{rl.included}
                    {used > rl.included ? ` (+${used - rl.included})` : ''}
                  </Text>
                </View>
              );
            })}
          </View>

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

          {loading && <Text style={styles.helper}>Loading...</Text>}

          {loadError && (
            <View style={{ marginBottom: 12 }}>
              <Text style={styles.errorText}>Could not load sizing details.</Text>
              <TouchableOpacity onPress={load}>
                <Text style={styles.linkText}>Try again</Text>
              </TouchableOpacity>
            </View>
          )}

          {!loading && !loadError && members.length === 0 && !form && (
            <Text style={styles.helper}>No party members added yet.</Text>
          )}

          {members.map((m) => {
            const filled = MEASURE_FIELDS.filter((f) => m[f.key] !== null && m[f.key] !== undefined);
            const confirming = confirmDeleteId === m.id;
            const isExtra = extras.ids.has(m.id);
            return (
              <View key={m.id} style={styles.memberCard}>
                <View style={styles.row}>
                  <Text style={styles.memberName}>{m.name}</Text>
                  <View style={styles.tagRow}>
                    {isExtra ? <Text style={styles.extraTag}>Extra</Text> : null}
                    {m.role ? <Text style={styles.roleTag}>{m.role}</Text> : null}
                  </View>
                </View>

                {filled.length === 0 ? (
                  <Text style={styles.meta}>
                    {isStaffSide || mode === SIZING.CLIENT
                      ? 'No measurements yet.'
                      : 'Measurements will be filled in by TLC.'}
                  </Text>
                ) : (
                  filled.map((f) => <Detail key={f.key} label={f.label} value={`${m[f.key]} in`} />)
                )}

                {m.notes ? <Text style={styles.notes}>Notes: {m.notes}</Text> : null}

                {canEditNames && (
                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.smallBtn} onPress={() => openForm(toForm(m))}>
                      <Text style={styles.smallBtnText}>Edit</Text>
                    </TouchableOpacity>
                    {canRemove(m) ? (
                      <TouchableOpacity
                        style={[styles.smallBtn, styles.removeBtn]}
                        onPress={() => (confirming ? handleDelete(m) : setConfirmDeleteId(m.id))}
                      >
                        <Text style={styles.smallBtnText}>{confirming ? 'Tap again to remove' : 'Remove'}</Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.metaSmall}>Has measurements. Ask TLC to remove.</Text>
                    )}
                  </View>
                )}
              </View>
            );
          })}

          {form && (
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>{form.id ? 'Edit Party Member' : 'Add Party Member'}</Text>

              <Text style={styles.label}>Full name</Text>
              <TextInput
                style={styles.input}
                value={form.name}
                onChangeText={(v) => setField('name', v)}
                placeholder="Enter the person's full name"
                placeholderTextColor={PLACEHOLDER}
              />

              <Text style={styles.label}>Role</Text>
              <View style={styles.chipRow}>
                {roleOptions.map((o) => {
                  const selected = form.role === o.role;
                  return (
                    <TouchableOpacity
                      key={o.role}
                      disabled={o.disabled}
                      style={[styles.chip, selected && styles.chipActive, o.disabled && styles.chipDisabled]}
                      onPress={() => pickRole(o.role)}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextActive]}>{o.role}</Text>
                      <Text style={[styles.chipSub, selected && styles.chipTextActive]}>{o.sub}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {needsAgree && (
                <TouchableOpacity style={styles.agreeBox} onPress={() => setAgree((a) => !a)} activeOpacity={0.8}>
                  <Text style={styles.agreeCheck}>{agree ? '☑' : '☐'}</Text>
                  <Text style={styles.agreeText}>
                    This is an additional {form.role}. An additional fee applies, which TLC will add to your
                    booking. I understand.
                  </Text>
                </TouchableOpacity>
              )}

              {wouldBeExtra && isStaffSide && (
                <View style={styles.extraBox}>
                  <Text style={styles.extraText}>
                    This counts as an additional {form.role} (additional fee applies).
                  </Text>
                </View>
              )}

              {canEditMeasure ? (
                <View>
                  <Text style={styles.label}>Measurements (inches)</Text>
                  <View style={styles.measureGrid}>
                    {MEASURE_FIELDS.map((f) => (
                      <View key={f.key} style={{ width: '48%' }}>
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
                    style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                    multiline
                    value={form.notes}
                    onChangeText={(v) => setField('notes', v)}
                    placeholder="Preferred fit, special requests, etc."
                    placeholderTextColor={PLACEHOLDER}
                  />
                </View>
              ) : (
                <Text style={styles.helper}>Measurements will be taken and entered by TLC staff.</Text>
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

          {canEditNames && !form && (
            <TouchableOpacity style={styles.addBtn} onPress={() => openForm({ ...emptyForm })}>
              <Text style={styles.addBtnText}>+ Add Party Member</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.plum, marginBottom: 8 },
  helper: { fontSize: 13, color: COLORS.gray, marginBottom: 12, lineHeight: 18 },
  helperTight: { fontSize: 13, color: COLORS.gray, lineHeight: 18 },
  errorText: { fontSize: 13, color: '#B04A4A', marginBottom: 4 },
  linkText: { fontSize: 14, color: COLORS.rose, fontWeight: 'bold' },
  notice: { backgroundColor: COLORS.soft, borderRadius: 12, padding: 16 },
  noticeText: { fontSize: 14, color: COLORS.plum, lineHeight: 20 },

  modeBox: { backgroundColor: COLORS.soft, borderRadius: 12, padding: 14, marginBottom: 14 },
  modeTitle: { fontSize: 13, fontWeight: 'bold', color: COLORS.plum, marginBottom: 8 },
  infoBox: { backgroundColor: COLORS.soft, borderRadius: 12, padding: 14, marginBottom: 14 },
  infoText: { fontSize: 13, color: COLORS.plum, lineHeight: 19 },

  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  pill: { backgroundColor: 'white', borderWidth: 1, borderColor: COLORS.soft, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 },
  pillDone: { backgroundColor: '#E6F3EA', borderColor: '#BFE0CB' },
  pillText: { fontSize: 12, color: COLORS.plum },
  pillTextDone: { color: '#2F7A4D', fontWeight: '600' },

  extraBox: { backgroundColor: '#FFF4DB', borderRadius: 10, padding: 12, marginBottom: 12 },
  extraText: { fontSize: 13, color: '#7A5A10', lineHeight: 18 },

  memberCard: { backgroundColor: 'white', borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.soft },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  tagRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  memberName: { fontSize: 17, fontWeight: 'bold', color: COLORS.plum, flexShrink: 1 },
  roleTag: { backgroundColor: COLORS.soft, color: COLORS.rose, fontSize: 11, fontWeight: 'bold', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  extraTag: { backgroundColor: '#FFF4DB', color: '#7A5A10', fontSize: 11, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  meta: { fontSize: 14, color: COLORS.gray, marginTop: 2 },
  metaSmall: { fontSize: 12, color: COLORS.gray, alignSelf: 'center', flexShrink: 1 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  detailLabel: { fontSize: 14, color: COLORS.gray },
  detailValue: { fontSize: 14, color: COLORS.plum, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  notes: { fontSize: 13, color: COLORS.plum, marginTop: 8, fontStyle: 'italic' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  smallBtn: { backgroundColor: COLORS.rose, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 16 },
  removeBtn: { backgroundColor: COLORS.plum },
  smallBtnText: { color: 'white', fontWeight: 'bold', fontSize: 13 },

  formCard: { backgroundColor: 'white', borderRadius: 16, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: COLORS.rose },
  formTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.plum, marginBottom: 6, marginTop: 4 },
  input: { backgroundColor: COLORS.soft, borderRadius: 10, padding: 12, fontSize: 15, color: COLORS.plum, marginBottom: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: COLORS.soft, alignItems: 'center' },
  chipActive: { backgroundColor: COLORS.rose },
  chipDisabled: { opacity: 0.4 },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipSub: { fontSize: 10, color: COLORS.gray, marginTop: 1 },
  chipTextActive: { color: 'white' },
  agreeBox: { flexDirection: 'row', gap: 10, backgroundColor: '#FFF4DB', borderRadius: 10, padding: 12, marginBottom: 12, alignItems: 'flex-start' },
  agreeCheck: { fontSize: 20, color: '#7A5A10', lineHeight: 22 },
  agreeText: { flex: 1, fontSize: 13, color: '#7A5A10', lineHeight: 18 },
  measureGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  measureLabel: { fontSize: 12, color: COLORS.gray, marginBottom: 4 },
  btn: { backgroundColor: COLORS.rose, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 28 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 15 },
  cancelBtn: { borderRadius: 10, paddingVertical: 12, paddingHorizontal: 20, backgroundColor: COLORS.soft },
  cancelText: { color: COLORS.plum, fontWeight: 'bold', fontSize: 15 },
  addBtn: { backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.rose, borderStyle: 'dashed', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  addBtnText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 15 },
});