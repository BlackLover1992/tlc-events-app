import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { EVENT_CATEGORIES } from '../data';
import { showAlert } from '../notify';
import { useResponsive, colWidth } from '../useResponsive';
import InclusionsEditor from './InclusionsEditor';
import {
  FREEBIE_RULE,
  toFormInclusions,
  normalizeInclusions,
  validateInclusions,
  listInclusions,
  diffInclusions,
} from '../inclusions';
import {
  savePackageDirect,
  setPackageActive,
  saveMotifDirect,
  submitChange,
  approveChange,
  rejectChange,
  withdrawChange,
} from '../catalogApi';

const PH = '#C4C4C4';
const SWATCHES = ['#E8A1BB', '#F6DCE6', '#FFFFFF', '#49323D', '#C69A78', '#AD5278', '#A8D5BA', '#9EC5E8', '#F3D58B', '#B9A7E0'];
const peso = (n) => `₱${Number(n).toLocaleString()}`;
const when = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const validIso = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T00:00:00`).getTime());

export default function CatalogManager({ role, user, packages, motifs, changes = [], onReload, initialTab = 'PACKAGES' }) {
  const isAdmin = role === 'Admin';
  const { isDesktop } = useResponsive();
  const width = colWidth(isDesktop ? 2 : 1);

  const [tab, setTab] = useState(initialTab);
  const [pkgForm, setPkgForm] = useState(null);
  const [motifForm, setMotifForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState({});

  const pending = changes.filter((c) => c.status === 'Pending');
  const pendingFor = (kind, id) => pending.filter((c) => c.kind === kind && c.targetId === id);
  const myPending = (kind, id) =>
    pending.find((c) => c.kind === kind && c.targetId === id && c.submittedBy === user.id);

  const done = async (title, message) => {
    await onReload();
    showAlert(title, message);
  };

  // ---------------- Packages ----------------
  const startPkg = (p) => {
    if (!p) {
      setPkgForm({
        id: null,
        categoryId: EVENT_CATEGORIES[0].id,
        name: '',
        price: '',
        guestCapacity: '',
        description: '',
        inclusions: toFormInclusions({}),
        replaceId: null,
        fromPending: false,
      });
      return;
    }
    const mine = !isAdmin ? myPending('package', p.id) : null;
    const src = mine ? mine.proposed : p;
    setPkgForm({
      id: p.id,
      categoryId: src.categoryId,
      name: src.name,
      price: String(src.price),
      guestCapacity: src.guestCapacity == null ? '' : String(src.guestCapacity),
      description: src.description || '',
      inclusions: toFormInclusions(src.inclusions),
      replaceId: mine ? mine.id : null,
      fromPending: !!mine,
    });
  };

  const setPkg = (patch) => setPkgForm((f) => ({ ...f, ...patch }));

  const savePkg = async () => {
    if (busy) return;
    const f = pkgForm;
    if (!f.name.trim()) return showAlert('Check the form', 'Please enter the package name.');
    if (!(Number(f.price) > 0)) return showAlert('Check the form', 'Please enter a valid price.');
    if (f.guestCapacity !== '' && (!Number.isInteger(Number(f.guestCapacity)) || Number(f.guestCapacity) < 1)) {
      return showAlert('Check the form', 'Guest capacity must be a whole number.');
    }
    const problem = validateInclusions(f.inclusions);
    if (problem) return showAlert('Check the inclusions', problem);

    const cat = EVENT_CATEGORIES.find((c) => c.id === f.categoryId) || EVENT_CATEGORIES[0];
    const proposed = {
      categoryId: cat.id,
      categoryName: cat.name,
      name: f.name.trim(),
      price: Number(f.price),
      guestCapacity: f.guestCapacity === '' ? null : Number(f.guestCapacity),
      description: f.description.trim(),
      inclusions: normalizeInclusions(f.inclusions),
    };

    setBusy(true);
    const res = isAdmin
      ? await savePackageDirect(proposed, f.id)
      : await submitChange({ kind: 'package', targetId: f.id, proposed, user, replaceId: f.replaceId });
    setBusy(false);
    if (res.error) return showAlert('Could not save', res.error.message || 'Please try again.');

    setPkgForm(null);
    if (!isAdmin) setTab('APPROVALS');
    await done(
      isAdmin ? 'Published' : 'Submitted for approval',
      isAdmin
        ? 'The package is now live for clients.'
        : 'The admin will review your changes. Clients will not see them until they are approved.'
    );
  };

  const toggleActive = async (p) => {
    if (busy) return;
    setBusy(true);
    const { error } = await setPackageActive(p.id, !p.isActive);
    setBusy(false);
    if (error) return showAlert('Update failed', 'Please try again.');
    await done(p.isActive ? 'Hidden' : 'Visible', p.isActive ? `${p.name} is hidden from clients.` : `${p.name} is visible to clients.`);
  };

  // ---------------- Motifs ----------------
  const startMotif = (m) => {
    if (!m) {
      setMotifForm({ id: null, name: '', color: SWATCHES[0], available: true, dates: [], dateInput: '', replaceId: null, fromPending: false });
      return;
    }
    const mine = !isAdmin ? myPending('motif', m.id) : null;
    const src = mine ? mine.proposed : m;
    setMotifForm({
      id: m.id,
      name: src.name,
      color: src.color,
      available: src.available,
      dates: [...(src.reservedDates || [])],
      dateInput: '',
      replaceId: mine ? mine.id : null,
      fromPending: !!mine,
    });
  };

  const setMotif = (patch) => setMotifForm((f) => ({ ...f, ...patch }));

  const addDate = () => {
    const d = motifForm.dateInput.trim();
    if (!validIso(d)) return showAlert('Invalid date', 'Use the format YYYY-MM-DD, for example 2026-12-25.');
    if (motifForm.dates.includes(d)) return setMotif({ dateInput: '' });
    setMotif({ dates: [...motifForm.dates, d].sort(), dateInput: '' });
  };

  const saveMotif = async () => {
    if (busy) return;
    const f = motifForm;
    if (!f.name.trim()) return showAlert('Check the form', 'Please enter the motif name.');
    if (!/^#[0-9A-Fa-f]{6}$/.test(f.color)) return showAlert('Check the color', 'Use a color like #E8A1BB, or tap a swatch.');

    const proposed = { name: f.name.trim(), color: f.color, available: f.available, reservedDates: f.dates };
    setBusy(true);
    const res = isAdmin
      ? await saveMotifDirect(proposed, f.id)
      : await submitChange({ kind: 'motif', targetId: f.id, proposed, user, replaceId: f.replaceId });
    setBusy(false);
    if (res.error) return showAlert('Could not save', res.error.message || 'Please try again.');

    setMotifForm(null);
    if (!isAdmin) setTab('APPROVALS');
    await done(
      isAdmin ? 'Published' : 'Submitted for approval',
      isAdmin ? 'The motif is now updated for clients.' : 'The admin will review your changes.'
    );
  };

  // ---------------- Approvals ----------------
  const changeTitle = (c) => {
    if (c.kind === 'package') {
      const cur = packages.find((p) => p.id === c.targetId);
      return cur ? `Package: ${cur.name}` : `New package: ${c.proposed.name}`;
    }
    const cur = motifs.find((m) => m.id === c.targetId);
    return cur ? `Motif: ${cur.name}` : `New motif: ${c.proposed.name}`;
  };

  const describeChange = (c) => {
    const p = c.proposed;
    const lines = [];
    if (c.kind === 'package') {
      const cur = packages.find((x) => x.id === c.targetId);
      if (!cur) {
        const l = listInclusions(p.inclusions);
        lines.push(`${p.categoryName} · ${peso(p.price)}${p.guestCapacity ? ` · up to ${p.guestCapacity} guests` : ''}`);
        lines.push(`${l.included.length} included · ${l.freebies.length} freebies`);
        return lines;
      }
      if (cur.name !== p.name) lines.push(`Name: ${cur.name} → ${p.name}`);
      if (cur.categoryId !== p.categoryId) lines.push(`Category: ${cur.categoryName} → ${p.categoryName}`);
      if (cur.price !== p.price) lines.push(`Price: ${peso(cur.price)} → ${peso(p.price)}`);
      if ((cur.guestCapacity ?? null) !== (p.guestCapacity ?? null)) {
        lines.push(`Guest capacity: ${cur.guestCapacity ?? 'none'} → ${p.guestCapacity ?? 'none'}`);
      }
      if ((cur.description || '') !== (p.description || '')) lines.push('Description changed');
      lines.push(...diffInclusions(cur.inclusions, p.inclusions));
    } else {
      const cur = motifs.find((x) => x.id === c.targetId);
      const dates = (p.reservedDates || []).join(', ') || 'none';
      if (!cur) {
        lines.push(`${p.available ? 'Available' : 'Unavailable'} · color ${p.color}`);
        lines.push(`Reserved dates: ${dates}`);
        return lines;
      }
      if (cur.name !== p.name) lines.push(`Name: ${cur.name} → ${p.name}`);
      if (cur.color !== p.color) lines.push(`Color: ${cur.color} → ${p.color}`);
      if (cur.available !== p.available) lines.push(`Availability: ${cur.available ? 'Available' : 'Unavailable'} → ${p.available ? 'Available' : 'Unavailable'}`);
      if ((cur.reservedDates || []).join(',') !== (p.reservedDates || []).join(',')) lines.push(`Reserved dates: ${dates}`);
    }
    if (lines.length === 0) lines.push('No visible differences from what is live now.');
    return lines;
  };

  const approve = async (c) => {
    if (busy) return;
    setBusy(true);
    const { error } = await approveChange(c, user.name);
    setBusy(false);
    if (error) return showAlert('Could not approve', error.message || 'Please try again.');
    await done('Approved', 'The change is now live for clients.');
  };

  const reject = async (c) => {
    if (busy) return;
    setBusy(true);
    const { error } = await rejectChange(c.id, (notes[c.id] || '').trim(), user.name);
    setBusy(false);
    if (error) return showAlert('Could not reject', error.message || 'Please try again.');
    await done('Rejected', 'The staff member will see your note.');
  };

  const withdraw = async (c) => {
    if (busy) return;
    setBusy(true);
    const { error } = await withdrawChange(c.id);
    setBusy(false);
    if (error) return showAlert('Could not withdraw', error.message || 'Please try again.');
    await done('Withdrawn', 'Your submission was removed.');
  };

  const renderChange = (c, actions) => (
    <View key={c.id} style={[styles.card, { width }]}>
      <View style={styles.row}>
        <Text style={styles.cardTitle}>{changeTitle(c)}</Text>
        <Text style={[styles.status, styles[`status${c.status}`]]}>{c.status}</Text>
      </View>
      <Text style={styles.meta}>By {c.submittedByName || 'Staff'} · {when(c.createdAt)}</Text>
      {describeChange(c).map((l, i) => (
        <Text key={i} style={styles.diffLine}>{l}</Text>
      ))}
      {c.status === 'Rejected' && c.reviewNote ? <Text style={styles.reject}>Reason: {c.reviewNote}</Text> : null}
      {actions}
    </View>
  );

  const pendingCount = pending.length;
  const reviewed = changes.filter((c) => c.status !== 'Pending').slice(0, 8);

  return (
    <View>
      <View style={styles.tabs}>
        {[
          ['PACKAGES', 'Packages'],
          ['MOTIFS', 'Motifs'],
          ['APPROVALS', `${isAdmin ? 'Approvals' : 'My Submissions'}${pendingCount ? ` (${pendingCount})` : ''}`],
        ].map(([key, label]) => (
          <TouchableOpacity key={key} style={[styles.tab, tab === key && styles.tabActive]} onPress={() => setTab(key)}>
            <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {!isAdmin && (
        <Text style={styles.noteBox}>
          Anything you change here is sent to the admin for approval. Clients only see it after it is approved.
        </Text>
      )}

      {/* ---------- PACKAGES ---------- */}
      {tab === 'PACKAGES' && !pkgForm && (
        <View>
          <TouchableOpacity style={styles.addBtn} onPress={() => startPkg(null)}>
            <Text style={styles.addBtnText}>+ New Package</Text>
          </TouchableOpacity>
          <View style={styles.grid}>
            {packages.map((p) => {
              const l = listInclusions(p.inclusions);
              const pend = pendingFor('package', p.id).length;
              return (
                <View key={p.id} style={[styles.card, { width }]}>
                  <View style={styles.row}>
                    <Text style={styles.cardTitle}>{p.name}</Text>
                    {!p.isActive ? <Text style={styles.hiddenTag}>Hidden</Text> : null}
                  </View>
                  <Text style={styles.meta}>
                    {p.categoryName} · {peso(p.price)}
                    {p.guestCapacity ? ` · up to ${p.guestCapacity} guests` : ''}
                  </Text>
                  <Text style={styles.meta}>✓ {l.included.length} included · 🎁 {l.freebies.length} freebies</Text>
                  {pend > 0 ? <Text style={styles.pendingTag}>⏳ {pend} change{pend === 1 ? '' : 's'} pending approval</Text> : null}
                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.btn} onPress={() => startPkg(p)}>
                      <Text style={styles.btnText}>Edit</Text>
                    </TouchableOpacity>
                    {isAdmin && (
                      <TouchableOpacity style={[styles.btnAlt, busy && styles.dim]} disabled={busy} onPress={() => toggleActive(p)}>
                        <Text style={styles.btnAltText}>{p.isActive ? 'Hide from clients' : 'Show to clients'}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {tab === 'PACKAGES' && pkgForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{pkgForm.id ? 'Edit Package' : 'New Package'}</Text>
          {pkgForm.fromPending ? (
            <Text style={styles.noteBox}>You are continuing your pending submission. Submitting again replaces it.</Text>
          ) : null}

          <Text style={styles.label}>Category</Text>
          <View style={styles.chipRow}>
            {EVENT_CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.chip, pkgForm.categoryId === c.id && styles.chipActive]}
                onPress={() => setPkg({ categoryId: c.id })}
              >
                <Text style={[styles.chipText, pkgForm.categoryId === c.id && styles.chipTextActive]}>
                  {c.icon} {c.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Package name</Text>
          <TextInput style={styles.input} value={pkgForm.name} onChangeText={(t) => setPkg({ name: t })} placeholder="Enter the package name" placeholderTextColor={PH} />

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Price (₱)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={pkgForm.price}
                onChangeText={(t) => setPkg({ price: t.replace(/[^0-9.]/g, '') })}
                placeholder="0"
                placeholderTextColor={PH}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Guest capacity</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={pkgForm.guestCapacity}
                onChangeText={(t) => setPkg({ guestCapacity: t.replace(/\D/g, '') })}
                placeholder="Optional"
                placeholderTextColor={PH}
              />
            </View>
          </View>

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
            multiline
            value={pkgForm.description}
            onChangeText={(t) => setPkg({ description: t })}
            placeholder="Short description shown to clients"
            placeholderTextColor={PH}
          />

          <Text style={styles.label}>Inclusions</Text>
          <Text style={styles.ruleBox}>{FREEBIE_RULE}</Text>
          <InclusionsEditor value={pkgForm.inclusions} onChange={(inc) => setPkg({ inclusions: inc })} />

          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.btn, busy && styles.dim]} disabled={busy} onPress={savePkg}>
              <Text style={styles.btnText}>{busy ? 'Saving...' : isAdmin ? 'Save & Publish' : 'Submit for Approval'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnAlt} onPress={() => setPkgForm(null)}>
              <Text style={styles.btnAltText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ---------- MOTIFS ---------- */}
      {tab === 'MOTIFS' && !motifForm && (
        <View>
          <TouchableOpacity style={styles.addBtn} onPress={() => startMotif(null)}>
            <Text style={styles.addBtnText}>+ New Motif</Text>
          </TouchableOpacity>
          <View style={styles.grid}>
            {motifs.map((m) => {
              const pend = pendingFor('motif', m.id).length;
              return (
                <View key={m.id} style={[styles.card, { width }]}>
                  <View style={styles.motifHead}>
                    <View style={[styles.swatch, { backgroundColor: m.color }]} />
                    <Text style={styles.cardTitle}>{m.name}</Text>
                  </View>
                  <Text style={styles.meta}>{m.available ? 'Available for booking' : 'Unavailable'}</Text>
                  <Text style={styles.meta}>
                    Reserved dates: {m.reservedDates.length ? m.reservedDates.join(', ') : 'None'}
                  </Text>
                  {pend > 0 ? <Text style={styles.pendingTag}>⏳ {pend} change{pend === 1 ? '' : 's'} pending approval</Text> : null}
                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.btn} onPress={() => startMotif(m)}>
                      <Text style={styles.btnText}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {tab === 'MOTIFS' && motifForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{motifForm.id ? 'Edit Motif' : 'New Motif'}</Text>
          {motifForm.fromPending ? (
            <Text style={styles.noteBox}>You are continuing your pending submission. Submitting again replaces it.</Text>
          ) : null}

          <Text style={styles.label}>Motif name</Text>
          <TextInput style={styles.input} value={motifForm.name} onChangeText={(t) => setMotif({ name: t })} placeholder="Enter the motif name" placeholderTextColor={PH} />

          <Text style={styles.label}>Color</Text>
          <View style={styles.chipRow}>
            {SWATCHES.map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.swatchBtn, { backgroundColor: c }, motifForm.color.toLowerCase() === c.toLowerCase() && styles.swatchOn]}
                onPress={() => setMotif({ color: c })}
              />
            ))}
          </View>
          <TextInput
            style={styles.input}
            value={motifForm.color}
            onChangeText={(t) => setMotif({ color: t })}
            autoCapitalize="none"
            placeholder="#E8A1BB"
            placeholderTextColor={PH}
          />

          <Text style={styles.label}>Availability</Text>
          <View style={styles.chipRow}>
            {[[true, 'Available for booking'], [false, 'Unavailable']].map(([val, label]) => (
              <TouchableOpacity
                key={label}
                style={[styles.chip, motifForm.available === val && styles.chipActive]}
                onPress={() => setMotif({ available: val })}
              >
                <Text style={[styles.chipText, motifForm.available === val && styles.chipTextActive]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Reserved dates</Text>
          <View style={styles.chipRow}>
            {motifForm.dates.length === 0 ? <Text style={styles.meta}>None</Text> : null}
            {motifForm.dates.map((d) => (
              <TouchableOpacity key={d} style={styles.chip} onPress={() => setMotif({ dates: motifForm.dates.filter((x) => x !== d) })}>
                <Text style={styles.chipText}>{d}  ✕</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.twoCol}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={motifForm.dateInput}
              onChangeText={(t) => setMotif({ dateInput: t })}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={PH}
              autoCapitalize="none"
              onSubmitEditing={addDate}
            />
            <TouchableOpacity style={[styles.btn, { alignSelf: 'flex-start' }]} onPress={addDate}>
              <Text style={styles.btnText}>Add date</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.btn, busy && styles.dim]} disabled={busy} onPress={saveMotif}>
              <Text style={styles.btnText}>{busy ? 'Saving...' : isAdmin ? 'Save & Publish' : 'Submit for Approval'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnAlt} onPress={() => setMotifForm(null)}>
              <Text style={styles.btnAltText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ---------- APPROVALS / MY SUBMISSIONS ---------- */}
      {tab === 'APPROVALS' && (
        <View>
          {isAdmin ? (
            <View>
              <Text style={styles.sectionTitle}>Waiting for your approval</Text>
              {pending.length === 0 ? <Text style={styles.meta}>Nothing is waiting right now.</Text> : null}
              <View style={styles.grid}>
                {pending.map((c) =>
                  renderChange(
                    c,
                    <View>
                      <TextInput
                        style={[styles.input, { marginTop: 10 }]}
                        value={notes[c.id] || ''}
                        onChangeText={(t) => setNotes((n) => ({ ...n, [c.id]: t }))}
                        placeholder="Reason if you reject (optional)"
                        placeholderTextColor={PH}
                      />
                      <View style={styles.actionRow}>
                        <TouchableOpacity style={[styles.btn, busy && styles.dim]} disabled={busy} onPress={() => approve(c)}>
                          <Text style={styles.btnText}>Approve & Publish</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.btnDark, busy && styles.dim]} disabled={busy} onPress={() => reject(c)}>
                          <Text style={styles.btnText}>Reject</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )
                )}
              </View>

              {reviewed.length > 0 ? <Text style={styles.sectionTitle}>Recently reviewed</Text> : null}
              <View style={styles.grid}>{reviewed.map((c) => renderChange(c, null))}</View>
            </View>
          ) : (
            <View>
              <Text style={styles.sectionTitle}>My submissions</Text>
              {changes.length === 0 ? <Text style={styles.meta}>You have not submitted any changes yet.</Text> : null}
              <View style={styles.grid}>
                {changes.map((c) =>
                  renderChange(
                    c,
                    c.status === 'Pending' ? (
                      <View style={styles.actionRow}>
                        <TouchableOpacity style={[styles.btnAlt, busy && styles.dim]} disabled={busy} onPress={() => withdraw(c)}>
                          <Text style={styles.btnAltText}>Withdraw</Text>
                        </TouchableOpacity>
                      </View>
                    ) : null
                  )
                )}
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: COLORS.soft, borderRadius: 12, padding: 4, marginBottom: 14, alignSelf: 'flex-start', flexWrap: 'wrap' },
  tab: { paddingVertical: 9, paddingHorizontal: 16, borderRadius: 9 },
  tabActive: { backgroundColor: COLORS.rose },
  tabText: { fontSize: 13, fontWeight: 'bold', color: COLORS.plum },
  tabTextActive: { color: COLORS.white },
  noteBox: { backgroundColor: COLORS.soft, color: COLORS.plum, fontSize: 13, lineHeight: 18, padding: 12, borderRadius: 10, marginBottom: 14, overflow: 'hidden' },
  ruleBox: { backgroundColor: '#FFF4DB', color: '#7A5A10', fontSize: 12, lineHeight: 17, padding: 10, borderRadius: 10, marginBottom: 10, overflow: 'hidden' },
  sectionTitle: { fontSize: 17, fontWeight: 'bold', color: COLORS.plum, marginVertical: 10 },

  addBtn: { backgroundColor: COLORS.white, borderWidth: 2, borderColor: COLORS.rose, borderStyle: 'dashed', borderRadius: 14, paddingVertical: 12, alignItems: 'center', marginBottom: 14 },
  addBtnText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 15 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.soft },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.plum, flexShrink: 1 },
  meta: { fontSize: 13, color: COLORS.gray, marginTop: 3 },
  diffLine: { fontSize: 13, color: COLORS.plum, marginTop: 4, lineHeight: 18 },
  reject: { fontSize: 13, color: '#B04A4A', marginTop: 8, fontStyle: 'italic' },
  hiddenTag: { backgroundColor: COLORS.soft, color: COLORS.gray, fontSize: 11, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  pendingTag: { fontSize: 12, color: '#7A5A10', backgroundColor: '#FFF4DB', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start', marginTop: 8, overflow: 'hidden' },
  status: { fontSize: 11, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  statusPending: { backgroundColor: '#FFF4DB', color: '#7A5A10' },
  statusApproved: { backgroundColor: '#E6F3EA', color: '#2F7A4D' },
  statusRejected: { backgroundColor: '#F8E3E3', color: '#B04A4A' },

  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  btn: { backgroundColor: COLORS.rose, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 18 },
  btnDark: { backgroundColor: COLORS.plum, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 18 },
  btnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  btnAlt: { backgroundColor: COLORS.soft, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 18 },
  btnAltText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 13 },
  dim: { opacity: 0.5 },

  formCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: COLORS.rose },
  formTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.plum, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.plum, marginBottom: 6, marginTop: 6 },
  input: { backgroundColor: COLORS.soft, borderRadius: 10, padding: 12, fontSize: 15, color: COLORS.plum, marginBottom: 10 },
  twoCol: { flexDirection: 'row', gap: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: COLORS.soft },
  chipActive: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipTextActive: { color: COLORS.white },

  motifHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: COLORS.gray },
  swatchBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: COLORS.gray },
  swatchOn: { borderWidth: 3, borderColor: COLORS.plum },
});