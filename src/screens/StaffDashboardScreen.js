import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { showAlert } from '../notify';
import Page from '../components/Page';
import SizingPanel from '../components/SizingPanel';
import InclusionsView from '../components/InclusionsView';
import CatalogManager from '../components/CatalogManager';
import ChecklistPanel from '../components/ChecklistPanel';
import { useResponsive, colWidth } from '../useResponsive';

const canOpenSizing = (b) =>
  b.status === 'Confirmed' || b.status === 'In Preparation' || b.status === 'Completed';

export default function StaffDashboardScreen({
  user,
  bookings,
  packages = [],
  motifs = [],
  changes = [],
  taskCounts = {},
  onUpdateBooking,
  onRefresh,
  onReloadCatalog,
  onReloadTasks,
  onNavigate,
}) {
  const { isWide, isDesktop } = useResponsive();
  const [tab, setTab] = useState('EVENTS'); // 'EVENTS' | 'CATALOG'
  const [busy, setBusy] = useState(false);
  const [openSizingId, setOpenSizingId] = useState(null);
  const [openInclId, setOpenInclId] = useState(null);
  const [openTaskId, setOpenTaskId] = useState(null);

  const pendingMine = changes.filter((c) => c.status === 'Pending').length;

  // The database only returns the bookings assigned to this staff account
  const events = bookings
    .filter((b) => b.status !== 'Cancelled')
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));

  const openTasks = events.reduce((sum, b) => {
    const c = taskCounts[b.dbId];
    return sum + (c ? c.total - c.done : 0);
  }, 0);

  const cols = isDesktop ? 2 : 1;

  const handleComplete = async (event) => {
    if (busy) return;
    setBusy(true);
    const { error } = await onUpdateBooking(event.dbId, { status: 'Completed' });
    setBusy(false);
    if (error) {
      showAlert('Update failed', 'The change could not be saved. Please try again.');
    } else {
      showAlert('Event Completed', `${event.id} has been marked as completed.`);
    }
  };

  const handleFreebies = async (event, eligible) => {
    if (busy) return;
    setBusy(true);
    const { error } = await onUpdateBooking(event.dbId, { freebiesEligible: eligible });
    setBusy(false);
    if (error) {
      showAlert('Update failed', 'The change could not be saved. Please try again.');
    } else {
      showAlert(
        'Freebies Updated',
        eligible
          ? `${event.id}: freebies apply.`
          : `${event.id}: freebies forfeited because the package was customized.`
      );
    }
  };

  return (
    <Page maxWidth={1100}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brandTitle}>TLC Staff Portal</Text>
          <Text style={styles.roleTag}>Coordinator: {user?.name}</Text>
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

      <View style={[styles.tabContainer, isWide && styles.tabContainerWide]}>
        <TouchableOpacity
          style={[styles.tab, tab === 'EVENTS' && styles.activeTab]}
          onPress={() => setTab('EVENTS')}
        >
          <Text style={[styles.tabText, tab === 'EVENTS' && styles.activeTabText]}>My Events</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'CATALOG' && styles.activeTab]}
          onPress={() => setTab('CATALOG')}
        >
          <Text style={[styles.tabText, tab === 'CATALOG' && styles.activeTabText]}>
            Packages & Motifs{pendingMine ? ` (${pendingMine})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'CATALOG' && (
        <CatalogManager
          role="Staff"
          user={user}
          packages={packages}
          motifs={motifs}
          changes={changes}
          onReload={onReloadCatalog}
        />
      )}

      {tab === 'EVENTS' && (
        <View>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{events.length}</Text>
              <Text style={styles.statLabel}>Assigned events</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{openTasks}</Text>
              <Text style={styles.statLabel}>Open tasks</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>My Assigned Events</Text>
          {events.length === 0 && (
            <Text style={styles.emptyText}>No events are assigned to you yet.</Text>
          )}
          <View style={styles.grid}>
            {events.map((event) => {
              const sizingOpen = openSizingId === event.id;
              const inclOpen = openInclId === event.id;
              const taskOpen = openTaskId === event.id;
              const closed = event.status === 'Completed';
              const counts = taskCounts[event.dbId];
              return (
                <View
                  key={event.id}
                  style={[styles.eventCard, { width: sizingOpen || inclOpen || taskOpen ? '100%' : colWidth(cols) }]}
                >
                  <View style={styles.cardHeader}>
                    <Text style={styles.eventType}>{event.eventType}</Text>
                    <Text style={styles.statusBadge}>{event.status}</Text>
                  </View>
                  <Text style={styles.clientName}>{event.clientName}</Text>
                  <Text style={styles.detailText}><Text style={styles.bold}>Package:</Text> {event.packageName}</Text>
                  <Text style={styles.detailText}><Text style={styles.bold}>Date:</Text> {event.eventDate}</Text>
                  <Text style={styles.detailText}><Text style={styles.bold}>Venue:</Text> {event.venue}</Text>
                  <Text style={styles.detailText}><Text style={styles.bold}>Motif:</Text> {event.motifName}</Text>
                  {counts ? (
                    <Text style={styles.detailText}>
                      <Text style={styles.bold}>Checklist:</Text> {counts.done}/{counts.total} done
                    </Text>
                  ) : null}

                  {canOpenSizing(event) && (
                    <TouchableOpacity
                      style={styles.sizingBtn}
                      onPress={() => setOpenTaskId(taskOpen ? null : event.id)}
                    >
                      <Text style={styles.sizingBtnText}>
                        {taskOpen ? 'Hide' : 'Open'} Checklist
                        {counts ? ` (${counts.done}/${counts.total})` : ''}
                      </Text>
                    </TouchableOpacity>
                  )}

                  {taskOpen && (
                    <View style={styles.sizingWrap}>
                      <ChecklistPanel booking={event} onChanged={onReloadTasks} />
                    </View>
                  )}

                  <TouchableOpacity
                    style={styles.sizingBtn}
                    onPress={() => setOpenInclId(inclOpen ? null : event.id)}
                  >
                    <Text style={styles.sizingBtnText}>{inclOpen ? 'Hide' : 'View'} Package Inclusions</Text>
                  </TouchableOpacity>

                  {inclOpen && (
                    <View style={styles.sizingWrap}>
                      <InclusionsView
                        inclusions={event.snapshot}
                        eligible={event.freebiesEligible}
                        busy={busy}
                        emptyText="No inclusions were recorded for this booking."
                        onToggleEligible={closed ? undefined : (v) => handleFreebies(event, v)}
                      />
                    </View>
                  )}

                  {canOpenSizing(event) && (
                    <TouchableOpacity
                      style={styles.sizingBtn}
                      onPress={() => setOpenSizingId(sizingOpen ? null : event.id)}
                    >
                      <Text style={styles.sizingBtnText}>
                        {sizingOpen ? 'Hide' : 'Open'} Sizing & Measurements
                      </Text>
                    </TouchableOpacity>
                  )}

                  {sizingOpen && (
                    <View style={styles.sizingWrap}>
                      <SizingPanel booking={event} viewerRole="Staff" onUpdateBooking={onUpdateBooking} />
                    </View>
                  )}

                  {event.status === 'In Preparation' && (
                    <TouchableOpacity
                      style={[styles.completeBtn, busy && styles.disabled]}
                      disabled={busy}
                      onPress={() => handleComplete(event)}
                    >
                      <Text style={styles.completeBtnText}>Mark as Completed</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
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

  tabContainer: { flexDirection: 'row', backgroundColor: COLORS.soft, borderRadius: 14, padding: 4, marginBottom: 20 },
  tabContainerWide: { maxWidth: 480 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  activeTab: { backgroundColor: COLORS.rose },
  tabText: { fontSize: 13, fontWeight: 'bold', color: COLORS.plum },
  activeTabText: { color: COLORS.white },

  stats: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  stat: { backgroundColor: COLORS.white, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 18, borderWidth: 1, borderColor: COLORS.soft, minWidth: 120 },
  statValue: { fontSize: 22, fontWeight: 'bold', color: COLORS.rose },
  statLabel: { fontSize: 12, color: COLORS.plum },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 10 },
  emptyText: { fontSize: 14, color: COLORS.gray, fontStyle: 'italic' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  eventCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  eventType: { fontSize: 12, fontWeight: 'bold', color: COLORS.blush, textTransform: 'uppercase' },
  statusBadge: { backgroundColor: COLORS.soft, color: COLORS.rose, fontSize: 11, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  clientName: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  detailText: { fontSize: 13, color: COLORS.plum, marginTop: 2 },
  bold: { fontWeight: 'bold' },
  sizingBtn: { backgroundColor: COLORS.soft, borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 12 },
  sizingBtnText: { color: COLORS.rose, fontWeight: 'bold', fontSize: 13 },
  sizingWrap: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: COLORS.soft },
  completeBtn: { backgroundColor: COLORS.rose, borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 12 },
  completeBtnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 13 },
  disabled: { opacity: 0.5 },

  bottomSpacer: { height: 60 },
});