import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import Page from '../components/Page';
import { prettyISO, daysBetween, toISO } from '../components/DateField';
import { useResponsive, colWidth } from '../useResponsive';
import { updateRentalRequest, saveRentalItem, setRentalItemActive } from '../rentalsApi';

const PH = '#C4C4C4';
const peso = (n) => `₱${Number(n).toLocaleString()}`;

const OPEN = ['Requested', 'Approved', 'Picked Up'];
const CLOSED = ['Returned', 'Declined', 'Cancelled'];
const DEPOSIT_OPTIONS = ['Not collected', 'Held', 'Refunded', 'Forfeited'];
const DEFAULT_CATEGORIES = ['Gowns', 'Suits', 'Accessories'];
const QUICK_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', 'One size'];

const STATUS_COLORS = {
  Requested: '#C98A1B',
  Approved: '#3A8F5C',
  'Picked Up': '#3B78B5',
  Returned: '#7A7A7A',
  Declined: '#B04A4A',
  Cancelled: '#B04A4A',
};

const emptyItem = {
  id: null,
  name: '',
  category: 'Gowns',
  description: '',
  price: '',
  deposit: '',
  maxDays: '3',
  sizes: [],
};

export default function RentalsManageScreen({ user, items, requests, onReload }) {
  const isAdmin = user.role === 'Admin';
  const { isDesktop } = useResponsive();
  const width = colWidth(isDesktop ? 2 : 1);
  const today = toISO(new Date());

  const [tab, setTab] = useState('REQUESTS');
  const [filter, setFilter] = useState('OPEN');
  const [busy, setBusy] = useState(false);
  const [reasons, setReasons] = useState({});
  const [payInputs, setPayInputs] = useState({});
  const [extraInputs, setExtraInputs] = useState({});
  const [itemForm, setItemForm] = useState(null);

  const openCount = requests.filter((r) => OPEN.includes(r.status)).length;
  const closedCount = requests.filter((r) => CLOSED.includes(r.status)).length;
  const shown = requests.filter((r) =>
    filter === 'OPEN' ? OPEN.includes(r.status) : filter === 'CLOSED' ? CLOSED.includes(r.status) : true
  );

  const act = async (r, fields, okTitle, okMessage) => {
    if (busy) return;
    setBusy(true);
    const { error } = await updateRentalRequest(r.id, fields);
    setBusy(false);
    if (error) return showAlert('Update failed', error.message || 'Please try again.');
    await onReload();
    showAlert(okTitle, okMessage);
  };

  const pay = (r) => {
    const amount = Number(payInputs[r.id]);
    if (!amount || amount <= 0) return showAlert('Enter an amount', 'Type the payment amount in pesos first.');
    const due = r.fee + r.extra;
    if (r.paid >= due) return showAlert('Nothing left to collect', 'This rental is already paid in full.');
    const newPaid = Math.min(r.paid + amount, due);
    setPayInputs((p) => ({ ...p, [r.id]: '' }));
    act(r, { paid: newPaid }, 'Payment recorded', `${r.itemName}: ${peso(newPaid)} collected.`);
  };

  const setExtra = (r) => {
    const raw = extraInputs[r.id];
    if (raw === undefined || raw === '') {
      return showAlert('Enter an amount', 'Type the total extra charges in pesos (use 0 to clear them).');
    }
    const amount = Number(raw);
    if (Number.isNaN(amount) || amount < 0) return showAlert('Invalid amount', 'Please enter a valid amount.');
    setExtraInputs((p) => ({ ...p, [r.id]: '' }));
    act(r, { extra: amount }, 'Extra charges updated', `${r.itemName}: extra charges are now ${peso(amount)}.`);
  };

  const decline = (r) =>
    act(
      r,
      { status: 'Declined', adminNote: (reasons[r.id] || '').trim() || null },
      'Declined',
      'The request was declined. The client can see your note.'
    );

  // ---------------- Catalog ----------------
  const startItem = (it) =>
    setItemForm(
      it
        ? {
            id: it.id,
            name: it.name,
            category: it.category,
            description: it.description,
            price: String(it.price),
            deposit: String(it.deposit),
            maxDays: String(it.maxDays),
            sizes: it.sizes.map((s) => ({ label: s.label, qty: String(s.qty) })),
          }
        : { ...emptyItem, sizes: [] }
    );

  const setF = (patch) => setItemForm((f) => ({ ...f, ...patch }));

  const setSize = (i, patch) =>
    setItemForm((f) => ({ ...f, sizes: f.sizes.map((s, idx) => (idx === i ? { ...s, ...patch } : s)) }));

  const addSize = (label) =>
    setItemForm((f) =>
      label && f.sizes.some((s) => s.label.trim().toLowerCase() === label.toLowerCase())
        ? f
        : { ...f, sizes: [...f.sizes, { label, qty: '1' }] }
    );

  const removeSize = (i) => setItemForm((f) => ({ ...f, sizes: f.sizes.filter((_, idx) => idx !== i) }));

  const saveItem = async () => {
    if (busy) return;
    const f = itemForm;
    if (!f.name.trim()) return showAlert('Check the form', 'Please enter the item name.');
    if (!f.category.trim()) return showAlert('Check the form', 'Please enter a category.');
    const price = Number(f.price);
    const deposit = Number(f.deposit || 0);
    const maxDays = Number(f.maxDays);
    if (f.price === '' || Number.isNaN(price) || price < 0) return showAlert('Check the form', 'Please enter the rental price.');
    if (Number.isNaN(deposit) || deposit < 0) return showAlert('Check the form', 'Please enter a valid deposit (or leave it empty).');
    if (!Number.isInteger(maxDays) || maxDays < 1 || maxDays > 30) {
      return showAlert('Check the form', 'The rental period must be between 1 and 30 days.');
    }
    if (f.sizes.length === 0) return showAlert('Check the form', 'Please add at least one size.');

    const seen = new Set();
    const sizes = [];
    for (const s of f.sizes) {
      const label = s.label.trim();
      const qty = Number(s.qty);
      if (!label) return showAlert('Check the sizes', 'Every size needs a name.');
      if (seen.has(label.toLowerCase())) return showAlert('Check the sizes', `The size "${label}" is listed twice.`);
      if (!Number.isInteger(qty) || qty < 0 || qty > 1000) {
        return showAlert('Check the sizes', `Enter how many pieces of size "${label}" you have (a whole number).`);
      }
      seen.add(label.toLowerCase());
      sizes.push({ label, qty });
    }

    setBusy(true);
    const { error } = await saveRentalItem(
      { name: f.name.trim(), category: f.category.trim(), description: f.description.trim(), price, deposit, maxDays, sizes },
      f.id
    );
    setBusy(false);
    if (error) return showAlert('Could not save', error.message || 'Please try again.');
    setItemForm(null);
    await onReload();
    showAlert('Saved', 'The rental item is updated.');
  };

  const toggleItem = async (it) => {
    if (busy) return;
    setBusy(true);
    const { error } = await setRentalItemActive(it.id, !it.isActive);
    setBusy(false);
    if (error) return showAlert('Update failed', 'Please try again.');
    await onReload();
    showAlert(
      it.isActive ? 'Hidden' : 'Visible',
      it.isActive ? `${it.name} is hidden from clients.` : `${it.name} is visible to clients.`
    );
  };

  const categoryChoices = [...new Set([...DEFAULT_CATEGORIES, ...items.map((i) => i.category)])];

  const renderRequest = (r) => {
    const color = STATUS_COLORS[r.status] || COLORS.gray;
    const due = r.fee + r.extra;
    const balance = due - r.paid;
    const overdue = r.status === 'Picked Up' && r.end < today;
    const depositOpen = r.status === 'Returned' && (r.depositStatus === 'Held' || r.depositStatus === 'Not collected');
    const days = daysBetween(r.start, r.end);

    return (
      <View key={r.id} style={[styles.card, { width }]}>
        <View style={styles.row}>
          <Text style={styles.cardTitle}>{r.itemName}</Text>
          <View style={[styles.badge, { backgroundColor: color }]}>
            <Text style={styles.badgeText}>{r.status}</Text>
          </View>
        </View>
        <Text style={styles.client}>{r.clientName}</Text>
        <Text style={styles.meta}>
          Size {r.size} × {r.qty}
        </Text>
        <Text style={styles.meta}>
          📅 {prettyISO(r.start)} to {prettyISO(r.end)} ({days} day{days === 1 ? '' : 's'})
        </Text>
        {overdue ? <Text style={styles.overdue}>⚠ Overdue: the return date has passed</Text> : null}
        {depositOpen ? <Text style={styles.overdue}>Deposit is still {r.depositStatus.toLowerCase()}. Mark it Refunded or Forfeited.</Text> : null}

        <Text style={styles.meta}>
          Fee {peso(r.fee)}
          {r.extra > 0 ? ` + extra ${peso(r.extra)}` : ''} · Paid {peso(r.paid)} · Balance {peso(balance)}
        </Text>
        <Text style={styles.meta}>
          Deposit {peso(r.deposit)}: {r.depositStatus}
        </Text>
        {r.notes ? <Text style={styles.notes}>Client note: {r.notes}</Text> : null}
        {r.adminNote ? <Text style={styles.notes}>Admin note: {r.adminNote}</Text> : null}

        {r.status === 'Requested' && isAdmin && (
          <View>
            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              value={reasons[r.id] || ''}
              onChangeText={(t) => setReasons((p) => ({ ...p, [r.id]: t }))}
              placeholder="Reason if you decline (optional)"
              placeholderTextColor={PH}
            />
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.btn, busy && styles.dim]}
                disabled={busy}
                onPress={() => act(r, { status: 'Approved' }, 'Approved', 'Stock is now reserved for those dates.')}
              >
                <Text style={styles.btnText}>Approve</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btnDark, busy && styles.dim]} disabled={busy} onPress={() => decline(r)}>
                <Text style={styles.btnText}>Decline</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        {r.status === 'Requested' && !isAdmin && <Text style={styles.waiting}>Waiting for the admin to approve.</Text>}

        {r.status === 'Approved' && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.btn, busy && styles.dim]}
              disabled={busy}
              onPress={() => act(r, { status: 'Picked Up' }, 'Picked up', 'Marked as picked up by the client.')}
            >
              <Text style={styles.btnText}>Mark Picked Up</Text>
            </TouchableOpacity>
            {isAdmin && (
              <TouchableOpacity
                style={[styles.btnAlt, busy && styles.dim]}
                disabled={busy}
                onPress={() => act(r, { status: 'Cancelled' }, 'Cancelled', 'The request was cancelled and the stock is free again.')}
              >
                <Text style={styles.btnAltText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {r.status === 'Picked Up' && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.btn, busy && styles.dim]}
              disabled={busy}
              onPress={() => act(r, { status: 'Returned' }, 'Returned', 'Marked as returned. The stock is free again.')}
            >
              <Text style={styles.btnText}>Mark Returned</Text>
            </TouchableOpacity>
          </View>
        )}

        {isAdmin && ['Approved', 'Picked Up', 'Returned'].includes(r.status) && (
          <View style={styles.manage}>
            <Text style={styles.manageLabel}>Record payment (fee and extra charges)</Text>
            <View style={styles.payRow}>
              <TextInput
                style={styles.payInput}
                keyboardType="numeric"
                value={payInputs[r.id] || ''}
                onChangeText={(t) => setPayInputs((p) => ({ ...p, [r.id]: t.replace(/[^0-9.]/g, '') }))}
                placeholder="Amount in ₱"
                placeholderTextColor={PH}
              />
              <TouchableOpacity style={[styles.btn, busy && styles.dim]} disabled={busy} onPress={() => pay(r)}>
                <Text style={styles.btnText}>Record</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.manageLabel}>Extra charges (late fee, damage)</Text>
            <View style={styles.payRow}>
              <TextInput
                style={styles.payInput}
                keyboardType="numeric"
                value={extraInputs[r.id] || ''}
                onChangeText={(t) => setExtraInputs((p) => ({ ...p, [r.id]: t.replace(/[^0-9.]/g, '') }))}
                placeholder={`Total extra in ₱ (now ${peso(r.extra)})`}
                placeholderTextColor={PH}
              />
              <TouchableOpacity style={[styles.btn, busy && styles.dim]} disabled={busy} onPress={() => setExtra(r)}>
                <Text style={styles.btnText}>Set</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.manageLabel}>Deposit</Text>
            <View style={styles.chipRow}>
              {DEPOSIT_OPTIONS.map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[styles.chip, r.depositStatus === d && styles.chipOn, busy && styles.dim]}
                  disabled={busy || r.depositStatus === d}
                  onPress={() => act(r, { depositStatus: d }, 'Deposit updated', `Deposit marked as ${d.toLowerCase()}.`)}
                >
                  <Text style={[styles.chipText, r.depositStatus === d && styles.chipTextOn]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  const form = itemForm;

  return (
    <Page maxWidth={1200}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Rentals</Text>
          <Text style={styles.sub}>{isAdmin ? 'Manage the catalog and rental requests' : 'Process pickups and returns'}</Text>
        </View>
        <TouchableOpacity onPress={onReload}>
          <Text style={styles.link}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {isAdmin && (
        <View style={styles.tabs}>
          {[
            ['REQUESTS', 'Requests'],
            ['CATALOG', 'Catalog'],
          ].map(([key, label]) => (
            <TouchableOpacity key={key} style={[styles.tab, tab === key && styles.tabOn]} onPress={() => setTab(key)}>
              <Text style={[styles.tabText, tab === key && styles.tabTextOn]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* ---------- REQUESTS ---------- */}
      {tab === 'REQUESTS' && (
        <View>
          <View style={styles.chipRow}>
            {[
              ['OPEN', `Open (${openCount})`],
              ['CLOSED', `Closed (${closedCount})`],
              ['ALL', 'All'],
            ].map(([key, label]) => (
              <TouchableOpacity key={key} style={[styles.chip, filter === key && styles.chipOn]} onPress={() => setFilter(key)}>
                <Text style={[styles.chipText, filter === key && styles.chipTextOn]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {shown.length === 0 ? <Text style={styles.empty}>No rental requests here.</Text> : null}
          <View style={styles.grid}>{shown.map(renderRequest)}</View>
        </View>
      )}

      {/* ---------- CATALOG (admin) ---------- */}
      {tab === 'CATALOG' && isAdmin && !form && (
        <View>
          <TouchableOpacity style={styles.addBtn} onPress={() => startItem(null)}>
            <Text style={styles.addBtnText}>+ New Rental Item</Text>
          </TouchableOpacity>
          {items.length === 0 ? <Text style={styles.empty}>No rental items yet. Add your first one above.</Text> : null}
          <View style={styles.grid}>
            {items.map((it) => {
              const stock = it.sizes.reduce((sum, s) => sum + s.qty, 0);
              return (
                <View key={it.id} style={[styles.card, { width }]}>
                  <View style={styles.row}>
                    <Text style={styles.cardTitle}>{it.name}</Text>
                    {!it.isActive ? <Text style={styles.hiddenTag}>Hidden</Text> : null}
                  </View>
                  <Text style={styles.meta}>
                    {it.category} · {peso(it.price)} per rental · {peso(it.deposit)} deposit · up to {it.maxDays} day
                    {it.maxDays === 1 ? '' : 's'}
                  </Text>
                  <Text style={styles.meta}>
                    Stock ({stock}): {it.sizes.map((s) => `${s.label} ×${s.qty}`).join(', ') || 'none'}
                  </Text>
                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.btn} onPress={() => startItem(it)}>
                      <Text style={styles.btnText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.btnAlt, busy && styles.dim]} disabled={busy} onPress={() => toggleItem(it)}>
                      <Text style={styles.btnAltText}>{it.isActive ? 'Hide from clients' : 'Show to clients'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {tab === 'CATALOG' && isAdmin && form && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{form.id ? 'Edit Rental Item' : 'New Rental Item'}</Text>

          <Text style={styles.label}>Item name</Text>
          <TextInput
            style={styles.input}
            value={form.name}
            onChangeText={(t) => setF({ name: t })}
            placeholder="e.g. Classic White Ball Gown"
            placeholderTextColor={PH}
          />

          <Text style={styles.label}>Category (pick one or type a new one)</Text>
          <View style={styles.chipRow}>
            {categoryChoices.map((c) => (
              <TouchableOpacity key={c} style={[styles.chip, form.category === c && styles.chipOn]} onPress={() => setF({ category: c })}>
                <Text style={[styles.chipText, form.category === c && styles.chipTextOn]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={styles.input}
            value={form.category}
            onChangeText={(t) => setF({ category: t })}
            placeholder="Category"
            placeholderTextColor={PH}
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, { height: 56, textAlignVertical: 'top' }]}
            multiline
            value={form.description}
            onChangeText={(t) => setF({ description: t })}
            placeholder="Color, fabric, fit, etc."
            placeholderTextColor={PH}
          />

          <View style={styles.fieldRow}>
            <View style={styles.field}>
              <Text style={styles.label}>Price per rental (₱)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={form.price}
                onChangeText={(t) => setF({ price: t.replace(/[^0-9.]/g, '') })}
                placeholder="0"
                placeholderTextColor={PH}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Refundable deposit (₱)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={form.deposit}
                onChangeText={(t) => setF({ deposit: t.replace(/[^0-9.]/g, '') })}
                placeholder="0"
                placeholderTextColor={PH}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Rental period (days)</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={form.maxDays}
                onChangeText={(t) => setF({ maxDays: t.replace(/\D/g, '') })}
                placeholder="3"
                placeholderTextColor={PH}
              />
            </View>
          </View>

          <Text style={styles.label}>Sizes and stock</Text>
          <View style={styles.chipRow}>
            {QUICK_SIZES.map((s) => (
              <TouchableOpacity key={s} style={styles.chip} onPress={() => addSize(s)}>
                <Text style={styles.chipText}>+ {s}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.chip} onPress={() => addSize('')}>
              <Text style={styles.chipText}>+ Other</Text>
            </TouchableOpacity>
          </View>
          {form.sizes.length === 0 ? <Text style={styles.empty}>Tap a size above to add it.</Text> : null}
          {form.sizes.map((s, i) => (
            <View key={i} style={styles.sizeRow}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
                value={s.label}
                onChangeText={(t) => setSize(i, { label: t })}
                placeholder="Size name"
                placeholderTextColor={PH}
              />
              <Text style={styles.meta}>pieces:</Text>
              <TextInput
                style={[styles.input, { width: 70, marginBottom: 0 }]}
                keyboardType="number-pad"
                value={s.qty}
                onChangeText={(t) => setSize(i, { qty: t.replace(/\D/g, '') })}
                placeholder="0"
                placeholderTextColor={PH}
              />
              <TouchableOpacity onPress={() => removeSize(i)}>
                <Text style={styles.remove}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}

          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.btn, busy && styles.dim]} disabled={busy} onPress={saveItem}>
              <Text style={styles.btnText}>{busy ? 'Saving...' : 'Save'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnAlt} onPress={() => setItemForm(null)}>
              <Text style={styles.btnAltText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={{ height: 40 }} />
    </Page>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, marginBottom: 12 },
  title: { fontSize: 24, fontWeight: 'bold', color: COLORS.rose },
  sub: { fontSize: 13, color: COLORS.plum, fontWeight: '600' },
  link: { fontSize: 14, color: COLORS.rose, fontWeight: 'bold' },

  tabs: { flexDirection: 'row', backgroundColor: COLORS.soft, borderRadius: 12, padding: 3, marginBottom: 12, alignSelf: 'flex-start' },
  tab: { paddingVertical: 8, paddingHorizontal: 18, borderRadius: 9 },
  tabOn: { backgroundColor: COLORS.rose },
  tabText: { fontSize: 13, fontWeight: 'bold', color: COLORS.plum },
  tabTextOn: { color: COLORS.white },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: COLORS.soft },
  chipOn: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipTextOn: { color: COLORS.white },

  empty: { fontSize: 13, color: COLORS.gray, fontStyle: 'italic', paddingVertical: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { backgroundColor: COLORS.white, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.soft },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 2 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.plum, flexShrink: 1 },
  client: { fontSize: 14, fontWeight: '600', color: COLORS.rose, marginBottom: 2 },
  meta: { fontSize: 13, color: COLORS.gray, marginTop: 3, lineHeight: 18 },
  notes: { fontSize: 13, color: COLORS.plum, marginTop: 4, fontStyle: 'italic' },
  overdue: { fontSize: 12, color: '#B04A4A', fontWeight: '700', marginTop: 4 },
  waiting: { fontSize: 12, color: COLORS.gray, fontStyle: 'italic', marginTop: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  badgeText: { color: 'white', fontSize: 11, fontWeight: 'bold' },
  hiddenTag: { backgroundColor: COLORS.soft, color: COLORS.gray, fontSize: 11, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },

  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  btn: { backgroundColor: COLORS.rose, borderRadius: 9, paddingVertical: 9, paddingHorizontal: 16 },
  btnDark: { backgroundColor: COLORS.plum, borderRadius: 9, paddingVertical: 9, paddingHorizontal: 16 },
  btnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  btnAlt: { backgroundColor: COLORS.soft, borderRadius: 9, paddingVertical: 9, paddingHorizontal: 16 },
  btnAltText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 13 },
  dim: { opacity: 0.5 },

  manage: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.soft },
  manageLabel: { fontSize: 12, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6, marginTop: 4 },
  payRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 6 },
  payInput: { flex: 1, backgroundColor: COLORS.soft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, color: COLORS.plum },

  addBtn: { backgroundColor: COLORS.white, borderWidth: 2, borderColor: COLORS.rose, borderStyle: 'dashed', borderRadius: 12, paddingVertical: 10, alignItems: 'center', marginBottom: 12 },
  addBtnText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 14 },
  formCard: { backgroundColor: COLORS.white, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.rose },
  formTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.plum, marginBottom: 4, marginTop: 8 },
  input: { backgroundColor: COLORS.soft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, color: COLORS.plum, marginBottom: 6 },
  fieldRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  field: { flexGrow: 1, flexBasis: 150 },
  sizeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  remove: { fontSize: 16, color: COLORS.plum, paddingHorizontal: 6 },
});