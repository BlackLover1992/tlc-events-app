import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import Page from '../components/Page';
import DateField, { toISO, daysBetween, addDaysISO, prettyISO } from '../components/DateField';
import { useResponsive, colWidth } from '../useResponsive';
import { getAvailability, createRentalRequest, updateRentalRequest } from '../rentalsApi';

const PH = '#C4C4C4';
const peso = (n) => `₱${Number(n).toLocaleString()}`;

const STATUS_COLORS = {
  Requested: '#C98A1B',
  Approved: '#3A8F5C',
  'Picked Up': '#3B78B5',
  Returned: '#7A7A7A',
  Declined: '#B04A4A',
  Cancelled: '#B04A4A',
};

const STATUS_NOTE = {
  Requested: 'Waiting for TLC to confirm availability.',
  Approved: 'Approved! TLC will arrange the pickup with you.',
  'Picked Up': 'Currently with you. Please return it on time.',
  Returned: 'Returned. Thank you!',
  Declined: 'TLC could not accept this request.',
  Cancelled: 'This request was cancelled.',
};

const OPEN = ['Requested', 'Approved', 'Picked Up'];

export default function RentalsScreen({ user, items, requests, onReload, onNavigate }) {
  const { isWide, isDesktop } = useResponsive();
  const cols = isDesktop ? 3 : isWide ? 2 : 1;
  const today = toISO(new Date());

  const [tab, setTab] = useState('BROWSE');
  const [cat, setCat] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(null);
  const [avail, setAvail] = useState(null); // null = still loading
  const [submitting, setSubmitting] = useState(false);
  const [cancelId, setCancelId] = useState(null);
  const [busy, setBusy] = useState(false);

  const list = items.filter((i) => i.isActive);
  const categories = [...new Set(list.map((i) => i.category))].sort();
  const shown = list.filter((i) => cat === 'ALL' || i.category === cat);
  const activeCount = requests.filter((r) => OPEN.includes(r.status)).length;

  // Date checks
  const invalid = !!form && form.end < form.start;
  const days = form && !invalid ? daysBetween(form.start, form.end) : 0;
  const tooLong = !!selected && days > selected.maxDays;
  const datesOk = !!form && !invalid && !tooLong;

  // Stock for the chosen dates
  useEffect(() => {
    if (!selected || !form || !datesOk) {
      setAvail(null);
      return undefined;
    }
    let alive = true;
    setAvail(null);
    getAvailability(selected.id, form.start, form.end).then(({ rows }) => {
      if (alive) setAvail(rows || []);
    });
    return () => {
      alive = false;
    };
  }, [selected, form && form.start, form && form.end]);

  const remainingFor = (label) => {
    if (avail === null) return null;
    const row = avail.find((a) => a.label === label);
    return row ? row.available : null;
  };

  const sizeRemaining = form && form.size ? remainingFor(form.size) : null;
  const maxQty = Math.min(10, sizeRemaining === null ? 10 : Math.max(sizeRemaining, 1));

  const openItem = (it) => {
    setSelected(it);
    setForm({ start: today, end: addDaysISO(today, it.maxDays - 1), size: '', qty: 1, notes: '' });
    setAvail(null);
  };

  const closeItem = () => {
    setSelected(null);
    setForm(null);
  };

  const changeStart = (v) =>
    setForm((f) => {
      const next = { ...f, start: v };
      if (next.end < v) next.end = addDaysISO(v, selected.maxDays - 1);
      return next;
    });

  const changeEnd = (v) => setForm((f) => ({ ...f, end: v }));

  const pickSize = (label) =>
    setForm((f) => {
      const rem = remainingFor(label);
      return { ...f, size: label, qty: rem !== null && f.qty > rem ? Math.max(rem, 1) : f.qty };
    });

  const setQty = (n) => setForm((f) => ({ ...f, qty: Math.min(Math.max(n, 1), maxQty) }));

  const submit = async () => {
    if (submitting) return;
    if (!form.size) return showAlert('Choose a size', 'Please pick a size first.');
    if (!datesOk) return showAlert('Check the dates', 'Please choose valid pickup and return dates.');
    if (sizeRemaining === 0) return showAlert('Not available', 'That size is not available for these dates.');
    if (sizeRemaining !== null && form.qty > sizeRemaining) {
      return showAlert('Not enough stock', `Only ${sizeRemaining} left for these dates.`);
    }

    setSubmitting(true);
    const { error } = await createRentalRequest(
      {
        itemId: selected.id,
        size: form.size,
        qty: form.qty,
        start: form.start,
        end: form.end,
        notes: form.notes.trim(),
      },
      user
    );
    setSubmitting(false);
    if (error) return showAlert('Could not send request', error.message || 'Please try again.');

    await onReload();
    closeItem();
    setTab('MINE');
    showAlert('Request sent', 'TLC will review your request and get in touch.');
  };

  const cancelRequest = async (r) => {
    if (cancelId !== r.id) {
      setCancelId(r.id);
      return;
    }
    if (busy) return;
    setBusy(true);
    const { error } = await updateRentalRequest(r.id, { status: 'Cancelled' });
    setBusy(false);
    setCancelId(null);
    if (error) return showAlert('Could not cancel', error.message || 'Please try again.');
    await onReload();
    showAlert('Cancelled', 'Your rental request was cancelled.');
  };

  const fee = selected && form ? selected.price * form.qty : 0;
  const dep = selected && form ? selected.deposit * form.qty : 0;

  return (
    <Page maxWidth={1100}>
      <TouchableOpacity onPress={() => onNavigate('DASHBOARD')} style={styles.backBtn}>
        <Text style={styles.back}>‹ Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.header}>Rentals</Text>
      <Text style={styles.subHeader}>Rent gowns, suits and accessories for your event.</Text>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'BROWSE' && styles.tabOn]}
          onPress={() => {
            setTab('BROWSE');
            closeItem();
          }}
        >
          <Text style={[styles.tabText, tab === 'BROWSE' && styles.tabTextOn]}>Browse</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'MINE' && styles.tabOn]}
          onPress={() => {
            setTab('MINE');
            closeItem();
          }}
        >
          <Text style={[styles.tabText, tab === 'MINE' && styles.tabTextOn]}>
            My Rentals{activeCount ? ` (${activeCount})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ---------- BROWSE: the list ---------- */}
      {tab === 'BROWSE' && !selected && (
        <View>
          {list.length > 0 && (
            <View style={styles.chipRow}>
              <TouchableOpacity style={[styles.chip, cat === 'ALL' && styles.chipOn]} onPress={() => setCat('ALL')}>
                <Text style={[styles.chipText, cat === 'ALL' && styles.chipTextOn]}>All</Text>
              </TouchableOpacity>
              {categories.map((c) => (
                <TouchableOpacity key={c} style={[styles.chip, cat === c && styles.chipOn]} onPress={() => setCat(c)}>
                  <Text style={[styles.chipText, cat === c && styles.chipTextOn]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {list.length === 0 ? (
            <Text style={styles.empty}>No rental items are available yet. Please check back soon.</Text>
          ) : (
            <View style={styles.grid}>
              {shown.map((it) => {
                const stock = it.sizes.reduce((sum, s) => sum + s.qty, 0);
                return (
                  <TouchableOpacity
                    key={it.id}
                    disabled={stock === 0}
                    style={[styles.card, { width: colWidth(cols) }, stock === 0 && styles.dim]}
                    onPress={() => openItem(it)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.cat}>{it.category}</Text>
                    <Text style={styles.name}>{it.name}</Text>
                    <Text style={styles.price}>
                      {peso(it.price)} <Text style={styles.per}>per rental</Text>
                    </Text>
                    <Text style={styles.meta}>
                      Up to {it.maxDays} day{it.maxDays === 1 ? '' : 's'} · {peso(it.deposit)} deposit
                    </Text>
                    <Text style={styles.meta}>Sizes: {it.sizes.map((s) => s.label).join(', ') || 'n/a'}</Text>
                    {it.description ? (
                      <Text style={styles.desc} numberOfLines={2}>
                        {it.description}
                      </Text>
                    ) : null}
                    <Text style={styles.hint}>{stock === 0 ? 'Out of stock' : 'Request this item ›'}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      )}

      {/* ---------- BROWSE: the request form ---------- */}
      {tab === 'BROWSE' && selected && form && (
        <View style={styles.formCard}>
          <TouchableOpacity onPress={closeItem}>
            <Text style={styles.back}>‹ Back to items</Text>
          </TouchableOpacity>

          <Text style={[styles.cat, { marginTop: 10 }]}>{selected.category}</Text>
          <Text style={styles.formTitle}>{selected.name}</Text>
          {selected.description ? <Text style={styles.desc}>{selected.description}</Text> : null}
          <Text style={styles.meta}>
            {peso(selected.price)} per rental · {peso(selected.deposit)} refundable deposit · up to {selected.maxDays} day
            {selected.maxDays === 1 ? '' : 's'}
          </Text>

          <Text style={styles.label}>Pickup and return dates</Text>
          <View style={styles.dateRow}>
            <DateField label="Pickup" value={form.start} min={today} onChange={changeStart} />
            <DateField label="Return" value={form.end} min={form.start} onChange={changeEnd} />
          </View>
          {invalid ? <Text style={styles.warn}>The return date must be on or after the pickup date.</Text> : null}
          {tooLong ? (
            <Text style={styles.warn}>
              This item can be rented for up to {selected.maxDays} day{selected.maxDays === 1 ? '' : 's'}. You chose {days}.
            </Text>
          ) : null}
          {datesOk ? (
            <Text style={styles.meta}>
              {prettyISO(form.start)} to {prettyISO(form.end)} · {days} day{days === 1 ? '' : 's'}
            </Text>
          ) : null}

          <Text style={styles.label}>Size</Text>
          <View style={styles.chipRow}>
            {selected.sizes.map((s) => {
              const rem = remainingFor(s.label);
              const out = rem === 0;
              const on = form.size === s.label;
              return (
                <TouchableOpacity
                  key={s.label}
                  disabled={out || !datesOk}
                  style={[styles.sizeChip, on && styles.chipOn, (out || !datesOk) && styles.dim]}
                  onPress={() => pickSize(s.label)}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{s.label}</Text>
                  <Text style={[styles.sizeSub, on && styles.chipTextOn]}>
                    {!datesOk ? 'Check dates' : rem === null ? 'Checking...' : out ? 'Unavailable' : `${rem} left`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {form.size && sizeRemaining === 0 ? (
            <Text style={styles.warn}>That size is not available for these dates. Please pick another size or date.</Text>
          ) : null}

          <Text style={styles.label}>Quantity</Text>
          <View style={styles.qtyRow}>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => setQty(form.qty - 1)}>
              <Text style={styles.qtyBtnText}>−</Text>
            </TouchableOpacity>
            <Text style={styles.qtyNum}>{form.qty}</Text>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => setQty(form.qty + 1)}>
              <Text style={styles.qtyBtnText}>+</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Notes (optional)</Text>
          <TextInput
            style={[styles.input, { height: 60, textAlignVertical: 'top' }]}
            multiline
            maxLength={500}
            value={form.notes}
            onChangeText={(t) => setForm((f) => ({ ...f, notes: t }))}
            placeholder="Your event, fitting preferences, etc."
            placeholderTextColor={PH}
          />

          <View style={styles.summary}>
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Rental fee</Text>
              <Text style={styles.sumValue}>{peso(fee)}</Text>
            </View>
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Refundable deposit</Text>
              <Text style={styles.sumValue}>{peso(dep)}</Text>
            </View>
            <View style={[styles.sumRow, styles.sumTotal]}>
              <Text style={styles.sumLabelBold}>Total</Text>
              <Text style={styles.sumValueBold}>{peso(fee + dep)}</Text>
            </View>
            <Text style={styles.sumNote}>
              This is a request. TLC will confirm availability, then arrange the payment and pickup with you.
            </Text>
          </View>

          <TouchableOpacity style={[styles.btn, submitting && styles.dim]} disabled={submitting} onPress={submit}>
            <Text style={styles.btnText}>{submitting ? 'Sending...' : 'Send Rental Request'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ---------- MY RENTALS ---------- */}
      {tab === 'MINE' && (
        <View>
          {requests.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.empty}>You have not requested any rentals yet.</Text>
              <TouchableOpacity style={styles.btn} onPress={() => setTab('BROWSE')}>
                <Text style={styles.btnText}>Browse Rentals</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.grid}>
              {requests.map((r) => {
                const color = STATUS_COLORS[r.status] || COLORS.gray;
                const balance = r.fee + r.extra - r.paid;
                return (
                  <View key={r.id} style={[styles.card, { width: colWidth(isDesktop ? 2 : 1) }]}>
                    <View style={styles.row}>
                      <Text style={styles.name}>{r.itemName}</Text>
                      <View style={[styles.badge, { backgroundColor: color }]}>
                        <Text style={styles.badgeText}>{r.status}</Text>
                      </View>
                    </View>
                    <Text style={styles.meta}>
                      Size {r.size} × {r.qty}
                    </Text>
                    <Text style={styles.meta}>
                      📅 {prettyISO(r.start)} to {prettyISO(r.end)}
                    </Text>
                    <Text style={styles.meta}>
                      Fee {peso(r.fee)}
                      {r.extra > 0 ? ` + extra charges ${peso(r.extra)}` : ''} · Paid {peso(r.paid)} · Balance {peso(balance)}
                    </Text>
                    <Text style={styles.meta}>
                      Deposit {peso(r.deposit)}: {r.depositStatus}
                    </Text>
                    <Text style={styles.status}>{STATUS_NOTE[r.status]}</Text>
                    {r.adminNote ? <Text style={styles.note}>TLC: {r.adminNote}</Text> : null}

                    {r.status === 'Requested' && (
                      <TouchableOpacity
                        style={[styles.btnAlt, busy && styles.dim]}
                        disabled={busy}
                        onPress={() => cancelRequest(r)}
                      >
                        <Text style={styles.btnAltText}>{cancelId === r.id ? 'Tap again to cancel' : 'Cancel request'}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  backBtn: { marginTop: 4, marginBottom: 8 },
  back: { fontSize: 16, color: COLORS.rose, fontWeight: 'bold' },
  header: { fontSize: 26, fontWeight: 'bold', color: COLORS.plum },
  subHeader: { fontSize: 14, color: COLORS.gray, marginTop: 2, marginBottom: 12 },

  tabs: { flexDirection: 'row', backgroundColor: COLORS.soft, borderRadius: 12, padding: 3, marginBottom: 14, alignSelf: 'flex-start' },
  tab: { paddingVertical: 8, paddingHorizontal: 18, borderRadius: 9 },
  tabOn: { backgroundColor: COLORS.rose },
  tabText: { fontSize: 13, fontWeight: 'bold', color: COLORS.plum },
  tabTextOn: { color: COLORS.white },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: COLORS.soft },
  chipOn: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.plum },
  chipTextOn: { color: COLORS.white },
  sizeChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, backgroundColor: COLORS.soft, alignItems: 'center', minWidth: 78 },
  sizeSub: { fontSize: 10, color: COLORS.gray, marginTop: 1 },
  dim: { opacity: 0.45 },

  empty: { fontSize: 14, color: COLORS.gray, fontStyle: 'italic', paddingVertical: 24 },
  emptyBox: { alignItems: 'flex-start' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.soft },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 },
  cat: { fontSize: 11, fontWeight: 'bold', color: COLORS.blush, textTransform: 'uppercase' },
  name: { fontSize: 17, fontWeight: 'bold', color: COLORS.plum, marginTop: 2, flexShrink: 1 },
  price: { fontSize: 20, fontWeight: 'bold', color: COLORS.rose, marginTop: 2 },
  per: { fontSize: 12, color: COLORS.gray, fontWeight: 'normal' },
  meta: { fontSize: 13, color: COLORS.gray, marginTop: 3, lineHeight: 18 },
  desc: { fontSize: 13, color: COLORS.plum, marginTop: 4, lineHeight: 18 },
  hint: { fontSize: 13, color: COLORS.rose, fontWeight: '600', marginTop: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  badgeText: { color: 'white', fontSize: 11, fontWeight: 'bold' },
  status: { fontSize: 13, color: COLORS.plum, marginTop: 6, fontStyle: 'italic' },
  note: { fontSize: 13, color: '#B04A4A', marginTop: 4 },

  formCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.rose },
  formTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.plum, marginVertical: 2 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.plum, marginBottom: 6, marginTop: 12 },
  dateRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  warn: { fontSize: 12, color: '#B04A4A', marginTop: 6, lineHeight: 17 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  qtyBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.soft, alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 20, fontWeight: 'bold', color: COLORS.rose, lineHeight: 22 },
  qtyNum: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, minWidth: 24, textAlign: 'center' },
  input: { backgroundColor: COLORS.soft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, color: COLORS.plum },

  summary: { backgroundColor: COLORS.soft, borderRadius: 12, padding: 12, marginTop: 14 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  sumTotal: { borderTopWidth: 1, borderTopColor: '#E8D5DD', paddingTop: 6, marginTop: 2, marginBottom: 6 },
  sumLabel: { fontSize: 13, color: COLORS.gray },
  sumValue: { fontSize: 13, color: COLORS.plum, fontWeight: '600' },
  sumLabelBold: { fontSize: 14, color: COLORS.plum, fontWeight: 'bold' },
  sumValueBold: { fontSize: 16, color: COLORS.rose, fontWeight: 'bold' },
  sumNote: { fontSize: 12, color: COLORS.gray, lineHeight: 17 },

  btn: { backgroundColor: COLORS.rose, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 24, alignItems: 'center', marginTop: 14 },
  btnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
  btnAlt: { backgroundColor: COLORS.soft, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 16, alignSelf: 'flex-start', marginTop: 10 },
  btnAltText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 13 },
});