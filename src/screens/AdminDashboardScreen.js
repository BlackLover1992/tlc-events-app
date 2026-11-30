import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { COLORS } from '../theme';
import { SAMPLE_BOOKINGS, MOTIFS } from '../data';

export default function AdminDashboardScreen({ user, onNavigate }) {
  const [bookings, setBookings] = useState(SAMPLE_BOOKINGS);
  const [activeTab, setActiveTab] = useState('OVERVIEW'); // 'OVERVIEW' | 'BOOKINGS' | 'MOTIFS'

  const handleUpdateStatus = (bookingId, newStatus) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: newStatus } : b))
    );
    Alert.alert('Status Updated', `Booking ${bookingId} marked as ${newStatus}`);
  };

  const totalRevenue = bookings.reduce((sum, b) => sum + (b.downPaymentPaid || 0), 0);
  const pendingInquiries = bookings.filter((b) => b.status === 'New Inquiry').length;
  const confirmedEvents = bookings.filter((b) => b.status === 'Confirmed' || b.status === 'In Preparation').length;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brandTitle}>TLC Control Center</Text>
          <Text style={styles.roleTag}>Administrator / Owner Portal</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={() => onNavigate('LOGIN')}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Navigation Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'OVERVIEW' && styles.activeTab]}
          onPress={() => setActiveTab('OVERVIEW')}
        >
          <Text style={[styles.tabText, activeTab === 'OVERVIEW' && styles.activeTabText]}>Overview</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'BOOKINGS' && styles.activeTab]}
          onPress={() => setActiveTab('BOOKINGS')}
        >
          <Text style={[styles.tabText, activeTab === 'BOOKINGS' && styles.activeTabText]}>Bookings ({bookings.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'MOTIFS' && styles.activeTab]}
          onPress={() => setActiveTab('MOTIFS')}
        >
          <Text style={[styles.tabText, activeTab === 'MOTIFS' && styles.activeTabText]}>Motif Inventory</Text>
        </TouchableOpacity>
      </View>

      {/* TAB 1: OVERVIEW METRICS */}
      {activeTab === 'OVERVIEW' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Financial & Event Analytics</Text>

          <View style={styles.metricsGrid}>
            <View style={styles.metricCard}>
              <Text style={styles.metricIcon}>💰</Text>
              <Text style={styles.metricValue}>₱{totalRevenue.toLocaleString()}</Text>
              <Text style={styles.metricLabel}>Collected Revenue</Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricIcon}>⏳</Text>
              <Text style={styles.metricValue}>{pendingInquiries}</Text>
              <Text style={styles.metricLabel}>Pending Inquiries</Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricIcon}>🎉</Text>
              <Text style={styles.metricValue}>{confirmedEvents}</Text>
              <Text style={styles.metricLabel}>Active Events</Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricIcon}>🎨</Text>
              <Text style={styles.metricValue}>{MOTIFS.filter((m) => m.available).length}</Text>
              <Text style={styles.metricLabel}>Active Motifs</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Recent Inquiries Requiring Action</Text>
          {bookings.filter((b) => b.status === 'New Inquiry').map((b) => (
            <View key={b.id} style={styles.inquiryCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.clientName}>{b.clientName}</Text>
                <Text style={styles.statusBadge}>{b.status}</Text>
              </View>
              <Text style={styles.cardDetail}><Text style={styles.boldText}>Event:</Text> {b.packageName}</Text>
              <Text style={styles.cardDetail}><Text style={styles.boldText}>Date:</Text> {b.eventDate}</Text>
              <Text style={styles.cardDetail}><Text style={styles.boldText}>Motif:</Text> {b.motifName}</Text>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.approveBtn]}
                  onPress={() => handleUpdateStatus(b.id, 'Confirmed')}
                >
                  <Text style={styles.actionBtnText}>Approve & Confirm</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.declineBtn]}
                  onPress={() => handleUpdateStatus(b.id, 'Cancelled')}
                >
                  <Text style={styles.actionBtnText}>Decline</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* TAB 2: BOOKINGS MANAGEMENT */}
      {activeTab === 'BOOKINGS' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Master Bookings Registry</Text>
          {bookings.map((b) => (
            <View key={b.id} style={styles.bookingCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.bookingId}>{b.id}</Text>
                <Text style={[styles.statusBadge, b.status === 'Confirmed' && styles.statusConfirmed]}>
                  {b.status}
                </Text>
              </View>

              <Text style={styles.clientName}>{b.clientName}</Text>
              <Text style={styles.cardDetail}><Text style={styles.boldText}>Type:</Text> {b.eventType}</Text>
              <Text style={styles.cardDetail}><Text style={styles.boldText}>Venue:</Text> {b.venue}</Text>
              <Text style={styles.cardDetail}><Text style={styles.boldText}>Date:</Text> {b.eventDate}</Text>
              <Text style={styles.cardDetail}><Text style={styles.boldText}>Quotation:</Text> ₱{b.totalAmount.toLocaleString()}</Text>
              <Text style={styles.cardDetail}><Text style={styles.boldText}>DP Collected:</Text> ₱{b.downPaymentPaid.toLocaleString()}</Text>
              <Text style={styles.cardDetail}><Text style={styles.boldText}>Coordinator:</Text> {b.assignedStaff}</Text>

              {b.status === 'Confirmed' && (
                <TouchableOpacity
                  style={styles.prepBtn}
                  onPress={() => handleUpdateStatus(b.id, 'In Preparation')}
                >
                  <Text style={styles.prepBtnText}>Move to In Preparation</Text>
                </TouchableOpacity>
              )}
            </View>
          ))}
        </View>
      )}

      {/* TAB 3: MOTIF INVENTORY MANAGEMENT */}
      {activeTab === 'MOTIFS' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Motif & Styling Inventory</Text>
          {MOTIFS.map((m) => (
            <View key={m.id} style={styles.motifCard}>
              <View style={styles.motifHeader}>
                <View style={[styles.colorBubble, { backgroundColor: m.color }]} />
                <Text style={styles.motifName}>{m.name}</Text>
              </View>
              <Text style={styles.cardDetail}>
                <Text style={styles.boldText}>Status:</Text> {m.available ? 'Active & Bookable' : 'Unavailable'}
              </Text>
              <Text style={styles.cardDetail}>
                <Text style={styles.boldText}>Reserved Dates:</Text> {m.reservedDates.length > 0 ? m.reservedDates.join(', ') : 'None'}
              </Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl, padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 10 },
  brandTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.rose },
  roleTag: { fontSize: 13, color: COLORS.plum, fontWeight: '600' },
  logoutBtn: { padding: 8 },
  logoutText: { color: COLORS.rose, fontWeight: 'bold' },

  tabContainer: { flexDirection: 'row', backgroundColor: COLORS.soft, borderRadius: 14, padding: 4, marginBottom: 20 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  activeTab: { backgroundColor: COLORS.rose },
  tabText: { fontSize: 13, fontWeight: 'bold', color: COLORS.plum },
  activeTabText: { color: COLORS.white },

  section: { gap: 14 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginVertical: 8 },

  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metricCard: { width: '48%', backgroundColor: COLORS.white, borderRadius: 16, padding: 16, alignItems: 'center', elevation: 2 },
  metricIcon: { fontSize: 28, marginBottom: 6 },
  metricValue: { fontSize: 18, fontWeight: 'bold', color: COLORS.rose, marginBottom: 2 },
  metricLabel: { fontSize: 12, color: COLORS.plum },

  inquiryCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, elevation: 2 },
  bookingCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, elevation: 2, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  clientName: { fontSize: 17, fontWeight: 'bold', color: COLORS.plum },
  bookingId: { fontSize: 14, fontWeight: 'bold', color: COLORS.blush },
  statusBadge: { backgroundColor: COLORS.soft, color: COLORS.rose, fontSize: 11, fontWeight: 'bold', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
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

  motifCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, elevation: 2 },
  motifHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  colorBubble: { width: 18, height: 18, borderRadius: 9, marginRight: 10, borderWidth: 1, borderColor: COLORS.gray },
  motifName: { fontSize: 16, fontWeight: 'bold', color: COLORS.plum },
  bottomSpacer: { height: 60 },
});