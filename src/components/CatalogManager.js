import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import { useResponsive, colWidth } from '../useResponsive';
import { useCatalog } from '../CatalogContext';
import InclusionsEditor from './InclusionsEditor';
import {
  FREEBIE_RULE,
  TYPE_LABELS,
  toFormInclusions,
  normalizeInclusions,
  validateInclusions,
  listInclusions,
  diffInclusions,
} from '../inclusions';
import { TEMPLATES, TEMPLATE_KEYS, defaultCounts, diffParty } from '../partyRules';
import {
  savePackageDirect,
  setPackageActive,
  saveMotifDirect,
  submitChange,
  approveChange,
  rejectChange,
  withdrawChange,
  saveCategory,
  setCategoryActive,
  saveInclusionItem,
  setInclusionItemActive,
} from '../catalogApi';

const PH = '#C4C4C4';
const SWATCHES = ['#E8A1BB', '#F6DCE6', '#FFFFFF', '#49323D', '#C69A78', '#AD5278', '#A8D5BA', '#9EC5E8', '#F3D58B', '#B9A7E0'];
const peso = (n) => `₱${Number(n).toLocaleString()}`;
const when = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const validIso = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(new Date(`${s}T00:00:00`).getTime());
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'item';

const partyToForm = (counts) => {
  const out = {};
  Object.keys(counts).forEach((k) => {
    out[k] = String(counts[k]);
  });
  return out;
};

const partyFromForm = (tpl, form) => {
  const out = {};
  (TEMPLATES[tpl] || TEMPLATES.general).counters.forEach((c) => {
    out[c.key] = Math.max(0, parseInt(form[c.key], 10) || 0);
  });
  return out;
};

export default function CatalogManager({ role, user, packages, motifs, changes = [], onReload, initialTab = 'PACKAGES' }) {
  const isAdmin = role === 'Admin';
  const { isDesktop } = useResponsive();
  const width = colWidth(isDesktop ? 2 : 1);
  const { categories, inclusionItems } = useCatalog();

  const [tab, setTab] = useState(initialTab);
  const [pkgForm, setPkgForm] = useState(null);
  const [motifForm, setMotifForm] = useState(null);
  const [catForm, setCatForm] = useState(null);
  const [itemForm, setItemForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState({});

  const catById = (id) => categories.find((c) => c.id === id);
  const tplOf = (id) => (catById(id) || {}).partyTemplate || 'general';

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
      const first = categories.find((c) => c.isActive);
      if (!first) {
        showAlert('Add a category first', 'There is no active category yet. An admin can add one under Categories.');
        return;
      }
      setPkgForm({
        id: null,
        categoryId: first.id,
        name: '',
        price: '',
        guestCapacity: '',
        description: '',
        inclusions: toFormInclusions({}),
        party: partyToForm(defaultCounts(first.partyTemplate)),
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
      party: partyToForm({ ...defaultCounts(tplOf(src.categoryId)), ...(src.party || {}) }),
      replaceId: mine ? mine.id : null,
      fromPending: !!mine,
    });
  };

  const setPkg = (patch) => setPkgForm((f) => ({ ...f, ...patch }));

  const pickCategory = (c) =>
    setPkgForm((f) => ({
      ...f,
      categoryId: c.id,
      // New role counters only when the template actually changes
      party: tplOf(f.categoryId) === c.partyTemplate ? f.party : partyToForm(defaultCounts(c.partyTemplate)),
    }));

  // Food follows the guest capacity until someone types a different number
  const onCapacity = (text) => {
    const cap = text.replace(/\D/g, '');
    setPkgForm((f) => {
      const next = { ...f, guestCapacity: cap };
      const food = f.inclusions.food;
      if (food && food.status !== 'none' && (food.qty === '' || food.qty === f.guestCapacity)) {
        next.inclusions = { ...f.inclusions, food: { ...food, qty: cap } };
      }
      return next;
    });
  };

  const onInclusions = (inc) =>
    setPkgForm((f) => {
      const was = f.inclusions.food;
      const now = inc.food;
      if (now && now.status !== 'none' && (!was || was.status === 'none') && now.qty === '' && f.guestCapacity) {
        return { ...f, inclusions: { ...inc, food: { ...now, qty: f.guestCapacity } } };
      }
      return { ...f, inclusions: inc };
    });

  const savePkg = async () => {
    if (busy) return;
    const f = pkgForm;
    if (!f.name.trim()) return showAlert('Check the form', 'Please enter the package name.');
    if (!(Number(f.price) > 0)) return showAlert('Check the form', 'Please enter a valid price.');
    if (f.guestCapacity !== '' && (!Number.isInteger(Number(f.guestCapacity)) || Number(f.guestCapacity) < 1)) {
      return showAlert('Check the form', 'Guest capacity must be a whole number.');
    }
    const cat = catById(f.categoryId);
    if (!cat) return showAlert('Check the form', 'Please choose a category.');

    let inc = f.inclusions;
    if (inc.food && inc.food.status !== 'none' && inc.food.qty === '' && f.guestCapacity) {
      inc = { ...inc, food: { ...inc.food, qty: f.guestCapacity } };
    }
    const problem = validateInclusions(inc);
    if (problem) return showAlert('Check the inclusions', problem);

    const proposed = {
      categoryId: cat.id,
      categoryName: cat.name,
      name: f.name.trim(),
      price: Number(f.price),
      guestCapacity: f.guestCapacity === '' ? null : Number(f.guestCapacity),
      description: f.description.trim(),
      inclusions: normalizeInclusions(inc),
      party: partyFromForm(cat.partyTemplate, f.party),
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

  // ---------------- Categories (admin) ----------------
  const startCat = (c) =>
    setCatForm(
      c
        ? { id: c.id, name: c.name, icon: c.icon, description: c.description, template: c.partyTemplate }
        : { id: null, name: '', icon: '🎉', description: '', template: 'general' }
    );

  const saveCat = async () => {
    if (busy) return;
    const f = catForm;
    if (!f.name.trim()) return showAlert('Check the form', 'Please enter the category name.');
    const nextOrder = categories.reduce((m, c) => Math.max(m, c.sortOrder), 0) + 10;
    setBusy(true);
    const { error } = await saveCategory(
      {
        name: f.name.trim(),
        icon: f.icon.trim() || '🎉',
        description: f.description.trim(),
        partyTemplate: f.template,
        sortOrder: nextOrder,
        newId: `CAT${Date.now().toString(36).toUpperCase()}`,
      },
      f.id
    );
    setBusy(false);
    if (error) return showAlert('Could not save', error.message || 'Please try again.');
    setCatForm(null);
    await done('Saved', 'The category is updated.');
  };

  const toggleCat = async (c) => {
    if (busy) return;
    setBusy(true);
    const { error } = await setCategoryActive(c.id, !c.isActive);
    setBusy(false);
    if (error) return showAlert('Update failed', 'Please try again.');
    await done(c.isActive ? 'Hidden' : 'Visible', c.isActive ? `${c.name} is hidden from clients.` : `${c.name} is visible to clients.`);
  };

  // ---------------- Inclusion items (admin) ----------------
  const startItem = (it) =>
    setItemForm(
      it
        ? { id: it.id, key: it.key, label: it.label, type: it.type, unit: it.unit, optionsText: it.options.join(', ') }
        : { id: null, key: '', label: '', type: 'tick', unit: '', optionsText: '' }
    );

  const saveItem = async () => {
    if (busy) return;
    const f = itemForm;
    if (!f.label.trim()) return showAlert('Check the form', 'Please enter the item name.');

    let options = [];
    if (f.type === 'choice') {
      options = f.optionsText.split(',').map((s) => s.trim()).filter(Boolean);
      options = options.filter((o, i) => options.indexOf(o) === i);
      if (options.length < 2) return showAlert('Check the form', 'A choice needs at least two options, separated by commas.');
    }
    const nextOrder = inclusionItems.reduce((m, i) => Math.max(m, i.sortOrder), 0) + 10;

    setBusy(true);
    const { error } = await saveInclusionItem(
      {
        key: f.id ? f.key : `${slug(f.label)}_${Date.now().toString(36)}`,
        label: f.label.trim(),
        type: f.type,
        unit: f.type === 'qty' ? f.unit.trim() || 'pcs' : '',
        options,
        sortOrder: nextOrder,
      },
      f.id
    );
    setBusy(false);
    if (error) return showAlert('Could not save', error.message || 'Please try again.');
    setItemForm(null);
    await done('Saved', 'The inclusion item is updated. It now shows in the package editor.');
  };

  const toggleItem = async (it) => {
    if (busy) return;
    setBusy(true);
    const { error } = await setInclusionItemActive(it.id, !it.active);
    setBusy(false);
    if (error) return showAlert('Update failed', 'Please try again.');
    await done(
      it.active ? 'Hidden' : 'Visible',
      it.active
        ? `${it.label} no longer shows for new packages. Packages that already use it keep it.`
        : `${it.label} shows in the package editor again.`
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
      if (p.party) lines.push(...diffParty(cur.party, p.party, tplOf(p.categoryId)));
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

  const tabs = [
    ['PACKAGES', 'Packages'],
    ['MOTIFS', 'Motifs'],
    ...(isAdmin ? [['CATEGORIES', 'Categories'], ['ITEMS', 'Inclusion Items']] : []),
    ['APPROVALS', `${isAdmin ? 'Approvals' : 'My Submissions'}${pendingCount ? ` (${pendingCount})` : ''}`],
  ];

  const form = pkgForm;
  const formTpl = form ? tplOf(form.categoryId) : 'general';
  const formCats = form ? categories.filter((c) => c.isActive || c.id === form.categoryId) : [];

  return (
    <View>
      <View style={styles.tabs}>
        {tabs.map(([key, label]) => (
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
      {tab === 'PACKAGES' && !form && (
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

      {tab === 'PACKAGES' && form && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{form.id ? 'Edit Package' : 'New Package'}</Text>
          {form.fromPending ? (
            <Text style={styles.noteBox}>You are continuing your pending submission. Submitting again replaces it.</Text>
          ) : null}

          <Text style={styles.label}>Category</Text>
          <View style={styles.chipRow}>
            {formCats.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.chip, form.categoryId === c.id && styles.chipActive]}
                onPress={() => pickCategory(c)}
              >
                <Text style={[styles.chipText, form.categoryId === c.id && styles.chipTextActive]}>
                  {c.icon} {c.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.fieldRow}>
            <View style={[styles.field, { flexBasis: 220 }]}>
              <Text style={styles.label}>Package name</Text>
              <TextInput style={styles.input} value={form.name} onChangeText={(t) => setPkg({ name: t })} placeholder="Enter the package name" placeholderTextColor={PH} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Price (₱)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={form.price}
                onChangeText={(t) => setPkg({ price: t.replace(/[^0-9.]/g, '') })}
                placeholder="0"
                placeholderTextColor={PH}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Guests / pax</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={form.guestCapacity}
                onChangeText={onCapacity}
                placeholder="Optional"
                placeholderTextColor={PH}
              />
            </View>
          </View>

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, { height: 60, textAlignVertical: 'top' }]}
            multiline
            value={form.description}
            onChangeText={(t) => setPkg({ description: t })}
            placeholder="Short description shown to clients"
            placeholderTextColor={PH}
          />

          <Text style={styles.label}>Party size ({TEMPLATES[formTpl].label} template)</Text>
          <Text style={styles.hint}>
            {formTpl === 'wedding'
              ? 'Used for the sizing tabs. Flower Girls come from the Flower Girls inclusion below. Sponsors are not part of a package unless you enter a number (0 = not included).'
              : 'Used for the sizing tabs when the client lists their party.'}
          </Text>
          <View style={styles.counterRow}>
            {TEMPLATES[formTpl].counters.map((c) => (
              <View key={c.key} style={styles.counter}>
                <Text style={styles.counterLabel}>{c.label}</Text>
                <TextInput
                  style={styles.counterInput}
                  keyboardType="number-pad"
                  value={form.party[c.key] ?? ''}
                  onChangeText={(t) => setPkg({ party: { ...form.party, [c.key]: t.replace(/\D/g, '') } })}
                  placeholder="0"
                  placeholderTextColor={PH}
                />
              </View>
            ))}
          </View>

          <Text style={styles.label}>Inclusions</Text>
          <Text style={styles.ruleBox}>
            {FREEBIE_RULE} Food fills in from the guest count and keeps following it until you type a different number.
          </Text>
          <InclusionsEditor value={form.inclusions} onChange={onInclusions} />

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

      {/* ---------- CATEGORIES (admin) ---------- */}
      {tab === 'CATEGORIES' && isAdmin && !catForm && (
        <View>
          <TouchableOpacity style={styles.addBtn} onPress={() => startCat(null)}>
            <Text style={styles.addBtnText}>+ New Category</Text>
          </TouchableOpacity>
          {categories.length === 0 ? (
            <Text style={styles.meta}>No categories loaded yet. Make sure the SQL from the update was run, then tap Refresh.</Text>
          ) : null}
          <View style={styles.grid}>
            {categories.map((c) => {
              const count = packages.filter((p) => p.categoryId === c.id).length;
              return (
                <View key={c.id} style={[styles.card, { width }]}>
                  <View style={styles.row}>
                    <Text style={styles.cardTitle}>{c.icon} {c.name}</Text>
                    {!c.isActive ? <Text style={styles.hiddenTag}>Hidden</Text> : null}
                  </View>
                  {c.description ? <Text style={styles.meta}>{c.description}</Text> : null}
                  <Text style={styles.meta}>
                    {count} package{count === 1 ? '' : 's'} · Sizing template: {TEMPLATES[c.partyTemplate].label}
                  </Text>
                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.btn} onPress={() => startCat(c)}>
                      <Text style={styles.btnText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.btnAlt, busy && styles.dim]} disabled={busy} onPress={() => toggleCat(c)}>
                      <Text style={styles.btnAltText}>{c.isActive ? 'Hide from clients' : 'Show to clients'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {tab === 'CATEGORIES' && isAdmin && catForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{catForm.id ? 'Edit Category' : 'New Category'}</Text>

          <View style={styles.fieldRow}>
            <View style={[styles.field, { flexBasis: 220 }]}>
              <Text style={styles.label}>Category name</Text>
              <TextInput
                style={styles.input}
                value={catForm.name}
                onChangeText={(t) => setCatForm({ ...catForm, name: t })}
                placeholder="e.g. Corporate Packages"
                placeholderTextColor={PH}
              />
            </View>
            <View style={[styles.field, { flexBasis: 90, flexGrow: 0 }]}>
              <Text style={styles.label}>Icon</Text>
              <TextInput
                style={styles.input}
                value={catForm.icon}
                onChangeText={(t) => setCatForm({ ...catForm, icon: t })}
                placeholder="🎉"
                placeholderTextColor={PH}
              />
            </View>
          </View>

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={styles.input}
            value={catForm.description}
            onChangeText={(t) => setCatForm({ ...catForm, description: t })}
            placeholder="Short description"
            placeholderTextColor={PH}
          />

          <Text style={styles.label}>Sizing template</Text>
          <Text style={styles.hint}>Decides which roles the client sees under Sizing & Measurements for packages in this category.</Text>
          <View style={styles.chipRow}>
            {TEMPLATE_KEYS.map((k) => (
              <TouchableOpacity
                key={k}
                style={[styles.chip, catForm.template === k && styles.chipActive]}
                onPress={() => setCatForm({ ...catForm, template: k })}
              >
                <Text style={[styles.chipText, catForm.template === k && styles.chipTextActive]}>{TEMPLATES[k].label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.meta}>{TEMPLATES[catForm.template].note}</Text>

          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.btn, busy && styles.dim]} disabled={busy} onPress={saveCat}>
              <Text style={styles.btnText}>{busy ? 'Saving...' : 'Save'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnAlt} onPress={() => setCatForm(null)}>
              <Text style={styles.btnAltText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ---------- INCLUSION ITEMS (admin) ---------- */}
      {tab === 'ITEMS' && isAdmin && !itemForm && (
        <View>
          <TouchableOpacity style={styles.addBtn} onPress={() => startItem(null)}>
            <Text style={styles.addBtnText}>+ New Inclusion Item</Text>
          </TouchableOpacity>
          <Text style={styles.hint}>
            These are the tick boxes in the package editor. Hiding an item removes it for new packages, while packages that already use it keep it.
          </Text>
          {inclusionItems.length === 0 ? (
            <Text style={styles.meta}>No items loaded yet. Make sure the SQL from the update was run, then tap Refresh.</Text>
          ) : null}
          <View style={styles.grid}>
            {inclusionItems.map((it) => (
              <View key={it.id} style={[styles.itemRow, { width }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemName, !it.active && styles.itemHidden]}>{it.label}</Text>
                  <Text style={styles.itemMeta}>
                    {TYPE_LABELS[it.type]}
                    {it.type === 'qty' && it.unit ? ` · ${it.unit}` : ''}
                    {it.type === 'choice' ? ` · ${it.options.join(' / ')}` : ''}
                    {!it.active ? ' · Hidden' : ''}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => startItem(it)}>
                  <Text style={styles.link}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity disabled={busy} onPress={() => toggleItem(it)}>
                  <Text style={[styles.link, styles.linkMuted]}>{it.active ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      )}

      {tab === 'ITEMS' && isAdmin && itemForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{itemForm.id ? 'Edit Inclusion Item' : 'New Inclusion Item'}</Text>

          <Text style={styles.label}>Item name</Text>
          <TextInput
            style={styles.input}
            value={itemForm.label}
            onChangeText={(t) => setItemForm({ ...itemForm, label: t })}
            placeholder="e.g. Drone Shots"
            placeholderTextColor={PH}
          />

          {!itemForm.id ? (
            <View>
              <Text style={styles.label}>What does it need?</Text>
              <View style={styles.chipRow}>
                {Object.keys(TYPE_LABELS).map((k) => (
                  <TouchableOpacity
                    key={k}
                    style={[styles.chip, itemForm.type === k && styles.chipActive]}
                    onPress={() => setItemForm({ ...itemForm, type: k })}
                  >
                    <Text style={[styles.chipText, itemForm.type === k && styles.chipTextActive]}>{TYPE_LABELS[k]}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            <Text style={styles.meta}>Type: {TYPE_LABELS[itemForm.type]} (cannot be changed after it is created)</Text>
          )}

          {itemForm.type === 'qty' && (
            <View>
              <Text style={styles.label}>Unit</Text>
              <TextInput
                style={styles.input}
                value={itemForm.unit}
                onChangeText={(t) => setItemForm({ ...itemForm, unit: t })}
                placeholder="pax, pcs, units..."
                placeholderTextColor={PH}
              />
            </View>
          )}

          {itemForm.type === 'choice' && (
            <View>
              <Text style={styles.label}>Options (separate with commas)</Text>
              <TextInput
                style={styles.input}
                value={itemForm.optionsText}
                onChangeText={(t) => setItemForm({ ...itemForm, optionsText: t })}
                placeholder="Small, Big"
                placeholderTextColor={PH}
              />
            </View>
          )}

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
                        style={[styles.input, { marginTop: 8 }]}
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
  tabs: { flexDirection: 'row', backgroundColor: COLORS.soft, borderRadius: 12, padding: 3, marginBottom: 10, alignSelf: 'flex-start', flexWrap: 'wrap' },
  tab: { paddingVertical: 7, paddingHorizontal: 13, borderRadius: 9 },
  tabActive: { backgroundColor: COLORS.rose },
  tabText: { fontSize: 13, fontWeight: 'bold', color: COLORS.plum },
  tabTextActive: { color: COLORS.white },
  noteBox: { backgroundColor: COLORS.soft, color: COLORS.plum, fontSize: 12, lineHeight: 17, padding: 10, borderRadius: 10, marginBottom: 10, overflow: 'hidden' },
  ruleBox: { backgroundColor: '#FFF4DB', color: '#7A5A10', fontSize: 12, lineHeight: 16, padding: 8, borderRadius: 8, marginBottom: 8, overflow: 'hidden' },
  hint: { fontSize: 12, color: COLORS.gray, lineHeight: 16, marginBottom: 6 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.plum, marginVertical: 8 },

  addBtn: { backgroundColor: COLORS.white, borderWidth: 2, borderColor: COLORS.rose, borderStyle: 'dashed', borderRadius: 12, paddingVertical: 9, alignItems: 'center', marginBottom: 10 },
  addBtnText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { backgroundColor: COLORS.white, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: COLORS.soft },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: 'bold', color: COLORS.plum, flexShrink: 1 },
  meta: { fontSize: 12, color: COLORS.gray, marginTop: 2, lineHeight: 17 },
  diffLine: { fontSize: 12, color: COLORS.plum, marginTop: 3, lineHeight: 17 },
  reject: { fontSize: 12, color: '#B04A4A', marginTop: 6, fontStyle: 'italic' },
  hiddenTag: { backgroundColor: COLORS.soft, color: COLORS.gray, fontSize: 11, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  pendingTag: { fontSize: 11, color: '#7A5A10', backgroundColor: '#FFF4DB', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, alignSelf: 'flex-start', marginTop: 6, overflow: 'hidden' },
  status: { fontSize: 11, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  statusPending: { backgroundColor: '#FFF4DB', color: '#7A5A10' },
  statusApproved: { backgroundColor: '#E6F3EA', color: '#2F7A4D' },
  statusRejected: { backgroundColor: '#F8E3E3', color: '#B04A4A' },

  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  btn: { backgroundColor: COLORS.rose, borderRadius: 9, paddingVertical: 8, paddingHorizontal: 16 },
  btnDark: { backgroundColor: COLORS.plum, borderRadius: 9, paddingVertical: 8, paddingHorizontal: 16 },
  btnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  btnAlt: { backgroundColor: COLORS.soft, borderRadius: 9, paddingVertical: 8, paddingHorizontal: 16 },
  btnAltText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 13 },
  dim: { opacity: 0.5 },

  formCard: { backgroundColor: COLORS.white, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.rose },
  formTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.plum, marginBottom: 4, marginTop: 6 },
  input: { backgroundColor: COLORS.soft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, color: COLORS.plum, marginBottom: 6 },
  fieldRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  field: { flexGrow: 1, flexBasis: 130 },
  twoCol: { flexDirection: 'row', gap: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 12, backgroundColor: COLORS.soft },
  chipActive: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipTextActive: { color: COLORS.white },

  counterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.soft, borderRadius: 8, paddingLeft: 10, paddingRight: 4, paddingVertical: 3 },
  counterLabel: { fontSize: 12, color: COLORS.plum, fontWeight: '600' },
  counterInput: { backgroundColor: COLORS.white, borderRadius: 6, width: 46, paddingHorizontal: 6, paddingVertical: 4, fontSize: 13, color: COLORS.plum, textAlign: 'center' },

  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.white, borderRadius: 10, borderWidth: 1, borderColor: COLORS.soft, paddingHorizontal: 10, paddingVertical: 6 },
  itemName: { fontSize: 14, fontWeight: '600', color: COLORS.plum },
  itemHidden: { color: COLORS.gray, textDecorationLine: 'line-through' },
  itemMeta: { fontSize: 11, color: COLORS.gray, marginTop: 1 },
  link: { fontSize: 13, color: COLORS.rose, fontWeight: 'bold' },
  linkMuted: { color: COLORS.gray },

  motifHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  swatch: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: COLORS.gray },
  swatchBtn: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: COLORS.gray },
  swatchOn: { borderWidth: 3, borderColor: COLORS.plum },
});