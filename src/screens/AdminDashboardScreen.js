import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import Page from '../components/Page';
import SizingPanel from '../components/SizingPanel';
import InclusionsView from '../components/InclusionsView';
import CatalogManager from '../components/CatalogManager';
import ChecklistPanel from '../components/ChecklistPanel';
import AdminSettings from '../components/AdminSettings';
import { useResponsive, colWidth } from '../useResponsive';

const canOpenSizing = (b) =>
  b.status === 'Confirmed' || b.status === 'In Preparation' || b.status === 'Completed';

export default function AdminDashboardScreen({
  user,
  bookings,
  motifs = [],
  packages = [],
  changes = [],
  team = [],
  templates = [],
  taskCounts = {},
  onUpdateBooking,
  onRefresh,
  onReloadCatalog,
  onReloadTasks,
  onReloadTemplates,
  onNavigate,
}) {
  const { isWide, isDesktop } = useResponsive();
  const [activeTab, setActiveTab] = useState('OVERVIEW'); // 'OVERVIEW' | 'BOOKINGS' | 'CATALOG' | 'SETTINGS'
  const [catalogStart, setCatalogStart] = useState('PACKAGES');
  const [busy, setBusy] = useState(false);
  const [payInputs, setPayInputs] = useState({});
  const [addOnInputs, setAddOnInputs] = useState({});
  const [openSizingId, setOpenSizingId] = useState(null);
  const [openInclId, setOpenInclId] = useState(null);
  const [openTaskId, setOpenTaskId] = useState(null);

  const staff = team.filter((p) => p.role === 'Staff');
  const labelFor = (s) =>
    staff.filter((x) => x.name === s.name).length > 1 ? `${s.name} (${s.email})` : s.name;

  const newestFirst = [...bookings].reverse();
  const pending = newestFirst.filter((b) => b.status === 'New Inquiry');
  const pendingCatalog = changes.filter((c) => c.status === 'Pending').length;
  const needCoordinator = bookings.filter(
    (b) => (b.status === 'Confirmed' || b.status === 'In Preparation') && !b.assignedStaffId
  );

  const totalRevenue = bookings.reduce((sum, b) => sum + (b.downPaymentPaid || 0), 0);
  const pendingInquiries = pending.length;
  const confirmedEvents = bookings.filter((b) => b.status === 'Confirmed' || b.status === 'In Preparation').length;

  const cardCols = isDesktop ? 2 : 1;
  const metricCols = isDesktop ? 4 : 2;

  const run = async (booking, fields, okTitle, okMessage) => {
    if (busy) return;
    setBusy(true);
    const { error } = await onUpdateBooking(booking.dbId, fields);
    setBusy(false);
    if (error) {
      showAlert('Update failed', 'The change could not be saved. Please check your connection and try again.');
    } else {
      if (onReloadTasks) onReloadTasks();
      showAlert(okTitle, okMessage);
    }
  };

  const handleUpdateStatus = (b, newStatus) =>
    run(b, { status: newStatus }, 'Status Updated', `Booking ${b.id} marked as ${newStatus}`);

  const handleAssign = (b, s) => {
    if (s ? b.assignedStaffId === s.id : !b.assignedStaffId) return;
    run(
      b,
      { assignedStaffId: s ? s.id : null },
      'Coordinator Updated',
      s ? `${s.name} is now handling ${b.id}.` : `${b.id} is now unassigned.`
    );
  };

  const handleAddPayment = (b) => {
    const amount = Number(payInputs[b.id]);
    if (!amount || amount <= 0) {
      showAlert('Enter an amount', 'Type the payment amount in pesos first.');
      return;
    }
    const due = b.totalAmount + (b.addOns || 0);
    const newPaid = Math.min(b.downPaymentPaid + amount, due);
    setPayInputs((p) => ({ ...p, [b.id]: '' }));
    run(
      b,
      { downPaymentPaid: newPaid },
      'Payment Recorded',
      `${b.id} now has ₱${newPaid.toLocaleString()} collected.`
    );
  };

  const handleSetAddOns = (b) => {
    const raw = addOnInputs[b.id];
    if (raw === undefined || raw === '') {
      showAlert('Enter an amount', 'Type the total add-on amount in pesos (use 0 to clear it).');
      return;
    }
    const amount = Number(raw);
    if (Number.isNaN(amount) || amount < 0) {
      showAlert('Invalid amount', 'Please enter a valid amount.');
      return;
    }
    setAddOnInputs((p) => ({ ...p, [b.id]: '' }));
    run(
      b,
      { addOns: amount },
      'Add-ons Updated',
      `${b.id} add-on charges are now ₱${amount.toLocaleString()}.`
    );
  };

  const tabLabel = (key) =>
    key === 'OVERVIEW'
      ? 'Overview'
      : key === 'BOOKINGS'
      ? `Bookings (${bookings.length})`
      : key === 'CATALOG'
      ? `Catalog${pendingCatalog ? ` (${pendingCatalog})` : ''}`
      : 'Settings';

  return (
    <Page maxWidth={1200}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brandTitle}>TLC Control Center</Text>
          <Text style={styles.roleTag}>Administrator / Owner Portal</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.logoutBtn} onPress={onRefresh}>
            <Text style={styles.logoutText}>Refresh</Text>
          </TouchableOpacity>
          {!isWide && (
            <TouchableOpacity style={styles.logoutBtn} onPress={() => onNavigate('LOGIN')}>
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Quick Navigation Tabs */}
      <View style={styles.tabContainer}>
        {['OVERVIEW', 'BOOKINGS', 'CATALOG', 'SETTINGS'].map((key) => (
          <TouchableOpacity
            key={key}
            style={[styles.tab, activeTab === key && styles.activeTab]}
            onPress={() => {
              if (key === 'CATALOG') setCatalogStart('PACKAGES');
              setActiveTab(key);
            }}
          >
            <Text style={[styles.tabText, activeTab === key && styles.activeTabText]}>{tabLabel(key)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* TAB 1: OVERVIEW METRICS */}
      {activeTab === 'OVERVIEW' && (
        <View style={styles.section}>
          {pendingCatalog > 0 && (
            <TouchableOpacity
              style={styles.notice}
              onPress={() => {
                setCatalogStart('APPROVALS');
                setActiveTab('CATALOG');
              }}
            >
              <Text style={styles.noticeText}>
                ⏳ {pendingCatalog} catalog change{pendingCatalog === 1 ? '' : 's'} waiting for your approval. Tap to review.
              </Text>
            </TouchableOpacity>
          )}

          {needCoordinator.length > 0 && (
            <TouchableOpacity style={styles.notice} onPress={() => setActiveTab('BOOKINGS')}>
              <Text style={styles.noticeText}>
                👤 {needCoordinator.length} confirmed booking{needCoordinator.length === 1 ? '' : 's'} {needCoordinator.length === 1 ? 'has' : 'have'} no
                coordinator yet. Tap to assign.
              </Text>
            </TouchableOpacity>
          )}

          <Text style={styles.sectionTitle}>Financial & Event Analytics</Text>

          <View style={styles.metricsGrid}>
            <View style={[styles.metricCard, { width: colWidth(metricCols) }]}>
              <Text style={styles.metricIcon}>💰</Text>
              <Text style={styles.metricValue}>₱{totalRevenue.toLocaleString()}</Text>
              <Text style={styles.metricLabel}>Collected Revenue</Text>
            </View>

            <View style={[styles.metricCard, { width: colWidth(metricCols) }]}>
              <Text style={styles.metricIcon}>⏳</Text>
              <Text style={styles.metricValue}>{pendingInquiries}</Text>
              <Text style={styles.metricLabel}>Pending Inquiries</Text>
            </View>

            <View style={[styles.metricCard, { width: colWidth(metricCols) }]}>
              <Text style={styles.metricIcon}>🎉</Text>
              <Text style={styles.metricValue}>{confirmedEvents}</Text>
              <Text style={styles.metricLabel}>Active Events</Text>
            </View>

            <View style={[styles.metricCard, { width: colWidth(metricCols) }]}>
              <Text style={styles.metricIcon}>🎨</Text>
              <Text style={styles.metricValue}>{motifs.filter((m) => m.available).length}</Text>
              <Text style={styles.metricLabel}>Active Motifs</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Recent Inquiries Requiring Action</Text>
          {pending.length === 0 && (
            <Text style={styles.emptyText}>No pending inquiries right now.</Text>
          )}
          <View style={styles.cardGrid}>
            {pending.map((b) => (
              <View key={b.id} style={[styles.inquiryCard, { width: colWidth(cardCols) }]}>
                <View style={styles.cardHeader}>
                  <Text style={styles.clientName}>{b.clientName}</Text>
                  <Text style={styles.statusBadge}>{b.status}</Text>
                </View>
                <Text style={styles.cardDetail}><Text style={styles.boldText}>Event:</Text> {b.packageName}</Text>
                <Text style={styles.cardDetail}><Text style={styles.boldText}>Date:</Text> {b.eventDate}</Text>
                <Text style={styles.cardDetail}><Text style={styles.boldText}>Motif:</Text> {b.motifName}</Text>

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.approveBtn, busy && styles.disabled]}
                    disabled={busy}
                    onPress={() => handleUpdateStatus(b, 'Confirmed')}
                  >
                    <Text style={styles.actionBtnText}>Approve & Confirm</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.declineBtn, busy && styles.disabled]}
                    disabled={busy}
                    onPress={() => handleUpdateStatus(b, 'Cancelled')}
                  >
                    <Text style={styles.actionBtnText}>Decline</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* TAB 2: BOOKINGS MANAGEMENT */}
      {activeTab === 'BOOKINGS' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Master Bookings Registry</Text>
          {newestFirst.length === 0 && (
            <Text style={styles.emptyText}>No bookings yet.</Text>
          )}
          <View style={styles.cardGrid}>
            {newestFirst.map((b) => {
              const closed = b.status === 'Cancelled' || b.status === 'Completed';
              const addOns = b.addOns || 0;
              const balance = b.totalAmount + addOns - b.downPaymentPaid;
              const sizingOpen = openSizingId === b.id;
              const inclOpen = openInclId === b.id;
              const taskOpen = openTaskId === b.id;
              const counts = taskCounts[b.dbId];
              const legacyName =
                !b.assignedStaffId && b.assignedStaff && b.assignedStaff !== 'Unassigned' ? b.assignedStaff : null;
              return (
                <View
                  key={b.id}
                  style={[
                    styles.bookingCard,
                    { width: sizingOpen || inclOpen || taskOpen ? '100%' : colWidth(cardCols) },
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <Text style={styles.bookingId}>{b.id}</Text>
                    <Text style={[styles.statusBadge, b.status === 'Confirmed' && styles.statusConfirmed]}>
                      {b.status}
                    </Text>
                  </View>

                  <Text style={styles.clientName}>{b.clientName}</Text>
                  <Text style={styles.cardDetail}><Text style={styles.boldText}>Package:</Text> {b.packageName}</Text>
                  <Text style={styles.cardDetail}><Text style={styles.boldText}>Type:</Text> {b.eventType}</Text>
                  <Text style={styles.cardDetail}><Text style={styles.boldText}>Venue:</Text> {b.venue}</Text>
                  <Text style={styles.cardDetail}><Text style={styles.boldText}>Date:</Text> {b.eventDate}</Text>
                  <Text style={styles.cardDetail}><Text style={styles.boldText}>Quotation:</Text> ₱{b.totalAmount.toLocaleString()}</Text>
                  {addOns > 0 ? (
                    <Text style={styles.cardDetail}><Text style={styles.boldText}>Add-ons:</Text> ₱{addOns.toLocaleString()}</Text>
                  ) : null}
                  <Text style={styles.cardDetail}><Text style={styles.boldText}>DP Collected:</Text> ₱{b.downPaymentPaid.toLocaleString()}</Text>
                  <Text style={styles.cardDetail}><Text style={styles.boldText}>Balance:</Text> ₱{balance.toLocaleString()}</Text>
                  <Text style={styles.cardDetail}><Text style={styles.boldText}>Coordinator:</Text> {b.assignedStaff}</Text>

                  {b.status === 'New Inquiry' && (
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.approveBtn, busy && styles.disabled]}
                        disabled={busy}
                        onPress={() => handleUpdateStatus(b, 'Confirmed')}
                      >
                        <Text style={styles.actionBtnText}>Approve & Confirm</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.declineBtn, busy && styles.disabled]}
                        disabled={busy}
                        onPress={() => handleUpdateStatus(b, 'Cancelled')}
                      >
                        <Text style={styles.actionBtnText}>Decline</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {b.status === 'Confirmed' && (
                    <TouchableOpacity
                      style={[styles.prepBtn, busy && styles.disabled]}
                      disabled={busy}
                      onPress={() => handleUpdateStatus(b, 'In Preparation')}
                    >
                      <Text style={styles.prepBtnText}>Move to In Preparation</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.sizingBtn}
                    onPress={() => setOpenInclId(inclOpen ? null : b.id)}
                  >
                    <Text style={styles.sizingBtnText}>{inclOpen ? 'Hide' : 'View'} Package Inclusions</Text>
                  </TouchableOpacity>

                  {inclOpen && (
                    <View style={styles.sizingWrap}>
                      <InclusionsView
                        inclusions={b.snapshot}
                        eligible={b.freebiesEligible}
                        busy={busy}
                        emptyText="No inclusions were recorded for this booking."
                        onToggleEligible={
                          closed
                            ? undefined
                            : (v) =>
                                run(
                                  b,
                                  { freebiesEligible: v },
                                  'Freebies Updated',
                                  v
                                    ? `${b.id}: freebies apply.`
                                    : `${b.id}: freebies forfeited because the package was customized.`
                                )
                        }
                      />
                    </View>
                  )}

                  {canOpenSizing(b) && (
                    <TouchableOpacity
                      style={styles.sizingBtn}
                      onPress={() => setOpenSizingId(sizingOpen ? null : b.id)}
                    >
                      <Text style={styles.sizingBtnText}>
                        {sizingOpen ? 'Hide' : 'Open'} Sizing & Measurements
                      </Text>
                    </TouchableOpacity>
                  )}

                  {sizingOpen && (
                    <View style={styles.sizingWrap}>
                      <SizingPanel booking={b} viewerRole="Admin" onUpdateBooking={onUpdateBooking} />
                    </View>
                  )}

                  {canOpenSizing(b) && (
                    <TouchableOpacity
                      style={styles.sizingBtn}
                      onPress={() => setOpenTaskId(taskOpen ? null : b.id)}
                    >
                      <Text style={styles.sizingBtnText}>
                        {taskOpen ? 'Hide' : 'Open'} Checklist
                        {counts ? ` (${counts.done}/${counts.total})` : ''}
                      </Text>
                    </TouchableOpacity>
                  )}

                  {taskOpen && (
                    <View style={styles.sizingWrap}>
                      <ChecklistPanel booking={b} onChanged={onReloadTasks} />
                    </View>
                  )}

                  {!closed && (
                    <View style={styles.manageBox}>
                      <Text style={styles.manageLabel}>Coordinator</Text>
                      {legacyName ? (
                        <Text style={styles.warnText}>
                          ⚠ "{legacyName}" is an old name that is not linked to a staff account. Pick a coordinator below.
                        </Text>
                      ) : null}
                      {staff.length === 0 ? (
                        <Text style={styles.hintText}>
                          No staff accounts yet. Add staff under Settings, Team.
                        </Text>
                      ) : (
                        <View style={styles.chipRow}>
                          <TouchableOpacity
                            style={[styles.chip, !b.assignedStaffId && styles.chipActive, busy && styles.disabled]}
                            disabled={busy}
                            onPress={() => handleAssign(b, null)}
                          >
                            <Text style={[styles.chipText, !b.assignedStaffId && styles.chipTextActive]}>Unassigned</Text>
                          </TouchableOpacity>
                          {staff.map((s) => (
                            <TouchableOpacity
                              key={s.id}
                              style={[styles.chip, b.assignedStaffId === s.id && styles.chipActive, busy && styles.disabled]}
                              disabled={busy}
                              onPress={() => handleAssign(b, s)}
                            >
                              <Text style={[styles.chipText, b.assignedStaffId === s.id && styles.chipTextActive]}>
                                {labelFor(s)}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}

                      <Text style={styles.manageLabel}>Record payment</Text>
                      <View style={styles.payRow}>
                        <TextInput
                          style={styles.payInput}
                          placeholder="Amount in ₱"
                          placeholderTextColor="#C4C4C4"
                          keyboardType="numeric"
                          value={payInputs[b.id] || ''}
                          onChangeText={(v) =>
                            setPayInputs((p) => ({ ...p, [b.id]: v.replace(/[^0-9.]/g, '') }))
                          }
                        />
                        <TouchableOpacity
                          style={[styles.payBtn, busy && styles.disabled]}
                          disabled={busy}
                          onPress={() => handleAddPayment(b)}
                        >
                          <Text style={styles.payBtnText}>Record</Text>
                        </TouchableOpacity>
                      </View>

                      <Text style={styles.manageLabel}>Add-on charges (extra attendants, etc.)</Text>
                      <View style={styles.payRow}>
                        <TextInput
                          style={styles.payInput}
                          placeholder={`Total add-ons in ₱ (now ₱${addOns.toLocaleString()})`}
                          placeholderTextColor="#C4C4C4"
                          keyboardType="numeric"
                          value={addOnInputs[b.id] || ''}
                          onChangeText={(v) =>
                            setAddOnInputs((p) => ({ ...p, [b.id]: v.replace(/[^0-9.]/g, '') }))
                          }
                        />
                        <TouchableOpacity
                          style={[styles.payBtn, busy && styles.disabled]}
                          disabled={busy}
                          onPress={() => handleSetAddOns(b)}
                        >
                          <Text style={styles.payBtnText}>Set</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* TAB 3: CATALOG (packages, motifs, categories, inclusion items, approvals) */}
      {activeTab === 'CATALOG' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Packages & Motifs</Text>
          <CatalogManager
            role="Admin"
            user={user}
            packages={packages}
            motifs={motifs}
            changes={changes}
            onReload={onReloadCatalog}
            initialTab={catalogStart}
          />
        </View>
      )}

      {/* TAB 4: SETTINGS (team, checklist template) */}
      {activeTab === 'SETTINGS' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <AdminSettings
            user={user}
            team={team}
            templates={templates}
            onChanged={onRefresh}
            onReloadTemplates={onReloadTemplates}
          />
        </View>
      )}

      <View style={styles.bottomSpacer} />
    </Page>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 10 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  brandTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.rose },
  roleTag: { fontSize: 13, color: COLORS.plum, fontWeight: '600' },
  logoutBtn: { padding: 8 },
  logoutText: { color: COLORS.rose, fontWeight: 'bold' },

  tabContainer: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: COLORS.soft, borderRadius: 14, padding: 4, marginBottom: 20, alignSelf: 'flex-start' },
  tab: { paddingVertical: 9, paddingHorizontal: 14, borderRadius: 10 },
  activeTab: { backgroundColor: COLORS.rose },
  tabText: { fontSize: 13, fontWeight: 'bold', color: COLORS.plum },
  activeTabText: { color: COLORS.white },

  notice: { backgroundColor: '#FFF4DB', borderRadius: 12, padding: 14 },
  noticeText: { fontSize: 14, color: '#7A5A10', fontWeight: '600', lineHeight: 20 },

  section: { gap: 14 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginVertical: 8 },
  emptyText: { fontSize: 14, color: COLORS.gray, fontStyle: 'italic' },

  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metricCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, alignItems: 'center', elevation: 2 },
  metricIcon: { fontSize: 28, marginBottom: 6 },
  metricValue: { fontSize: 18, fontWeight: 'bold', color: COLORS.rose, marginBottom: 2 },
  metricLabel: { fontSize: 12, color: COLORS.plum },

  cardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  inquiryCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, elevation: 2 },
  bookingCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  clientName: { fontSize: 17, fontWeight: 'bold', color: COLORS.plum },
  bookingId: { fontSize: 14, fontWeight: 'bold', color: COLORS.blush },
  statusBadge: { backgroundColor: COLORS.soft, color: COLORS.rose, fontSize: 11, fontWeight: 'bold', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  statusConfirmed: { backgroundColor: COLORS.rose, color: COLORS.white },
  cardDetail: { fontSize: 13, color: COLORS.plum, marginTop: 4 },
  boldText: { fontWeight: 'bold' },

  actionRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  actionBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  approveBtn: { backgroundColor: COLORS.rose },
  declineBtn: { backgroundColor: COLORS.plum },
  actionBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  prepBtn: { backgroundColor: COLORS.blush, borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 12 },
  prepBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  sizingBtn: { backgroundColor: COLORS.soft, borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 12 },
  sizingBtnText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 13 },
  sizingWrap: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: COLORS.soft },
  disabled: { opacity: 0.5 },

  manageBox: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.soft },
  manageLabel: { fontSize: 12, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6, marginTop: 4 },
  warnText: { fontSize: 12, color: '#B04A4A', lineHeight: 17, marginBottom: 6 },
  hintText: { fontSize: 12, color: COLORS.gray, lineHeight: 17, marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: COLORS.soft },
  chipActive: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipTextActive: { color: COLORS.white },
  payRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 10 },
  payInput: { flex: 1, backgroundColor: COLORS.soft, borderRadius: 10, padding: 10, fontSize: 14, color: COLORS.plum },
  payBtn: { backgroundColor: COLORS.rose, borderRadius: 10, paddingVertical: 11, paddingHorizontal: 18 },
  payBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },

  bottomSpacer: { height: 60 },
});