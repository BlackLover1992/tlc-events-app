import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import Page from '../components/Page';
import { useResponsive } from '../useResponsive';
import { fetchPartyMembers, savePartyMember, deletePartyMember } from '../partyApi';

const STATUS_COLORS = {
  'New Inquiry': '#C98A1B',
  'Confirmed': '#3A8F5C',
  'In Preparation': '#3B78B5',
  'Completed': '#7A7A7A',
  'Cancelled': '#B04A4A',
};

const ROLES = [
  'Bride', 'Groom', 'Bridesmaid', 'Groomsman', 'Flower Girl',
  'Ring Bearer', 'Debutante', 'Escort', 'Godparent', 'Other',
];

const MEASURE_FIELDS = [
  { key: 'height', label: 'Height' },
  { key: 'chest', label: 'Chest / Bust' },
  { key: 'waist', label: 'Waist' },
  { key: 'hips', label: 'Hips' },
  { key: 'shoulder', label: 'Shoulder width' },
  { key: 'sleeve', label: 'Sleeve length' },
  { key: 'length', label: 'Inseam / Gown length' },
];

const emptyForm = {
  id: null,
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
  name: m.name,
  role: m.role || '',
  height: m.height == null ? '' : String(m.height),
  chest: m.chest == null ? '' : String(m.chest),
  waist: m.waist == null ? '' : String(m.waist),
  hips: m.hips == null ? '' : String(m.hips),
  shoulder: m.shoulder == null ? '' : String(m.shoulder),
  sleeve: m.sleeve == null ? '' : String(m.sleeve),
  length: m.length == null ? '' : String(m.length),
  notes: m.notes || '',
});

const validate = (f) => {
  if (!f.name.trim()) return 'Please enter the name of the party member.';
  for (const field of MEASURE_FIELDS) {
    const v = f[field.key];
    if (v === '') continue;
    const n = Number(v);
    if (Number.isNaN(n) || n <= 0 || n > 120) {
      return `${field.label} must be a number between 1 and 120 (inches).`;
    }
  }
  return null;
};

const peso = (n) => `₱${Number(n).toLocaleString()}`;

const prettyDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

function Detail({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function MyBookingDetailScreen({ booking: initial, bookings, onNavigate }) {
  const { isDesktop } = useResponsive();

  // Always use the freshest copy of the booking (its status may have just changed)
  const booking = bookings.find((b) => b.dbId === initial.dbId) || initial;
  const canEdit = booking.status === 'Confirmed' || booking.status === 'In Preparation';
  const canView = canEdit || booking.status === 'Completed';
  const color = STATUS_COLORS[booking.status] || COLORS.gray;
  const balance = booking.totalAmount - booking.downPaymentPaid;

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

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

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = async () => {
    if (saving) return;
    const problem = validate(form);
    if (problem) {
      showAlert('Check the form', problem);
      return;
    }
    setSaving(true);
    const { error } = await savePartyMember(booking.dbId, form);
    setSaving(false);
    if (error) {
      showAlert(
        'Could not save',
        'Sizing can only be changed while your booking is confirmed. Please try again.'
      );
      return;
    }
    setForm(null);
    await load();
  };

  const handleDelete = async (m) => {
    const { error } = await deletePartyMember(m.id);
    setConfirmDeleteId(null);
    if (error) {
      showAlert('Could not remove', 'Please try again.');
      return;
    }
    await load();
  };

  return (
    <Page maxWidth={1100}>
      <TouchableOpacity onPress={() => onNavigate('MY_BOOKINGS')} style={styles.backBtn}>
        <Text style={styles.back}>‹ Back to My Bookings</Text>
      </TouchableOpacity>

      <View style={isDesktop ? styles.twoCol : null}>
        {/* LEFT: booking summary */}
        <View style={isDesktop ? styles.leftCol : null}>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.bookingId}>{booking.id}</Text>
              <View style={[styles.badge, { backgroundColor: color }]}>
                <Text style={styles.badgeText}>{booking.status}</Text>
              </View>
            </View>
            <Text style={styles.pkgName}>{booking.packageName}</Text>
            <Text style={styles.meta}>{booking.eventType}</Text>
            <Text style={styles.meta}>📅 {prettyDate(booking.eventDate)}</Text>

            <View style={styles.details}>
              <Detail label="Motif" value={booking.motifName} />
              <Detail label="Venue" value={booking.venue} />
              <Detail
                label="Guests"
                value={booking.guestCount ? String(booking.guestCount) : 'To be confirmed'}
              />
              <Detail label="Assigned staff" value={booking.assignedStaff} />
              <Detail label="Total" value={peso(booking.totalAmount)} />
              <Detail label="Paid" value={peso(booking.downPaymentPaid)} />
              <Detail label="Balance" value={peso(balance)} />
            </View>
          </View>
        </View>

        {/* RIGHT: sizing & measurements */}
        <View style={isDesktop ? styles.rightCol : null}>
          <Text style={styles.sectionTitle}>Sizing & Measurements</Text>

          {!canView && (
            <View style={styles.notice}>
              <Text style={styles.noticeText}>
                {booking.status === 'Cancelled'
                  ? 'This booking was cancelled, so sizing is not available.'
                  : '🔒 Sizing & Measurements unlock once TLC confirms your booking.'}
              </Text>
            </View>
          )}

          {canView && (
            <View>
              <Text style={styles.helper}>
                {canEdit
                  ? 'Add each person who will wear attire for your event. Measurements are in inches.'
                  : 'Your event is completed, so sizing is now view-only.'}
              </Text>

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
                return (
                  <View key={m.id} style={styles.memberCard}>
                    <View style={styles.row}>
                      <Text style={styles.memberName}>{m.name}</Text>
                      {m.role ? <Text style={styles.roleTag}>{m.role}</Text> : null}
                    </View>

                    {filled.length === 0 ? (
                      <Text style={styles.meta}>No measurements yet.</Text>
                    ) : (
                      filled.map((f) => <Detail key={f.key} label={f.label} value={`${m[f.key]} in`} />)
                    )}

                    {m.notes ? <Text style={styles.notes}>Notes: {m.notes}</Text> : null}

                    {canEdit && (
                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          style={styles.smallBtn}
                          onPress={() => {
                            setConfirmDeleteId(null);
                            setForm(toForm(m));
                          }}
                        >
                          <Text style={styles.smallBtnText}>Edit</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.smallBtn, styles.removeBtn]}
                          onPress={() => (confirming ? handleDelete(m) : setConfirmDeleteId(m.id))}
                        >
                          <Text style={styles.smallBtnText}>{confirming ? 'Tap again to remove' : 'Remove'}</Text>
                        </TouchableOpacity>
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
                    placeholder="e.g. Ana Reyes"
                  />

                  <Text style={styles.label}>Role</Text>
                  <View style={styles.chipRow}>
                    {ROLES.map((r) => (
                      <TouchableOpacity
                        key={r}
                        style={[styles.chip, form.role === r && styles.chipActive]}
                        onPress={() => setField('role', form.role === r ? '' : r)}
                      >
                        <Text style={[styles.chipText, form.role === r && styles.chipTextActive]}>{r}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={styles.label}>Measurements (inches)</Text>
                  <View style={styles.measureGrid}>
                    {MEASURE_FIELDS.map((f) => (
                      <View key={f.key} style={{ width: isDesktop ? '31.5%' : '48%' }}>
                        <Text style={styles.measureLabel}>{f.label}</Text>
                        <TextInput
                          style={styles.input}
                          keyboardType="decimal-pad"
                          value={form[f.key]}
                          onChangeText={(v) => setField(f.key, v.replace(/[^0-9.]/g, ''))}
                          placeholder="0"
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
                  />

                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={[styles.btn, saving && { opacity: 0.6 }]}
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

              {canEdit && !form && (
                <TouchableOpacity style={styles.addBtn} onPress={() => setForm({ ...emptyForm })}>
                  <Text style={styles.addBtnText}>+ Add Party Member</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </View>

      <View style={{ height: 40 }} />
    </Page>
  );
}

const styles = StyleSheet.create({
  backBtn: { marginTop: 4, marginBottom: 10 },
  back: { fontSize: 16, color: COLORS.rose, fontWeight: 'bold' },

  twoCol: { flexDirection: 'row', gap: 24, alignItems: 'flex-start' },
  leftCol: { width: '34%' },
  rightCol: { flex: 1 },

  card: { backgroundColor: 'white', borderRadius: 16, padding: 18, marginBottom: 20, borderWidth: 1, borderColor: COLORS.soft },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  bookingId: { fontSize: 13, color: COLORS.gray, fontWeight: '600' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: 'white', fontSize: 12, fontWeight: 'bold' },
  pkgName: { fontSize: 20, fontWeight: 'bold', color: COLORS.plum, marginBottom: 4 },
  meta: { fontSize: 14, color: COLORS.gray, marginTop: 2 },
  details: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.soft },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  detailLabel: { fontSize: 14, color: COLORS.gray },
  detailValue: { fontSize: 14, color: COLORS.plum, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 12 },

  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.plum, marginBottom: 8 },
  helper: { fontSize: 13, color: COLORS.gray, marginBottom: 12, lineHeight: 18 },
  errorText: { fontSize: 13, color: '#B04A4A', marginBottom: 4 },
  linkText: { fontSize: 14, color: COLORS.rose, fontWeight: 'bold' },
  notice: { backgroundColor: COLORS.soft, borderRadius: 12, padding: 16 },
  noticeText: { fontSize: 14, color: COLORS.plum, lineHeight: 20 },

  memberCard: { backgroundColor: 'white', borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.soft },
  memberName: { fontSize: 17, fontWeight: 'bold', color: COLORS.plum, flexShrink: 1 },
  roleTag: { backgroundColor: COLORS.soft, color: COLORS.rose, fontSize: 11, fontWeight: 'bold', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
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
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: COLORS.soft },
  chipActive: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipTextActive: { color: 'white' },
  measureGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  measureLabel: { fontSize: 12, color: COLORS.gray, marginBottom: 4 },
  btn: { backgroundColor: COLORS.rose, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 28 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 15 },
  cancelBtn: { borderRadius: 10, paddingVertical: 12, paddingHorizontal: 20, backgroundColor: COLORS.soft },
  cancelText: { color: COLORS.plum, fontWeight: 'bold', fontSize: 15 },
  addBtn: { backgroundColor: 'white', borderWidth: 2, borderColor: COLORS.rose, borderStyle: 'dashed', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  addBtnText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 15 },
});