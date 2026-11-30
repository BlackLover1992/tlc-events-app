import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { COLORS } from '../theme';
import { SAMPLE_BOOKINGS, SAMPLE_CHECKLIST } from '../data';

export default function StaffDashboardScreen({ user, onNavigate }) {
  const [checklist, setChecklist] = useState(SAMPLE_CHECKLIST);

  const toggleTask = (taskId) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === taskId ? { ...item, completed: !item.completed } : item))
    );
  };

  const assignedEvents = SAMPLE_BOOKINGS.filter((b) => b.assignedStaff === 'Elena Santos' || b.assignedStaff === user?.name);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brandTitle}>TLC Staff Portal</Text>
          <Text style={styles.roleTag}>Coordinator: {user?.name || 'Elena Santos'}</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={() => onNavigate('LOGIN')}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Assigned Events Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>My Assigned Events</Text>
        {assignedEvents.map((event) => (
          <View key={event.id} style={styles.eventCard}>
            <View style={styles.cardHeader}>
              <Text style={styles.eventType}>{event.eventType}</Text>
              <Text style={styles.statusBadge}>{event.status}</Text>
            </View>
            <Text style={styles.clientName}>{event.clientName}</Text>
            <Text style={styles.detailText}><Text style={styles.bold}>Date:</Text> {event.eventDate}</Text>
            <Text style={styles.detailText}><Text style={styles.bold}>Venue:</Text> {event.venue}</Text>
            <Text style={styles.detailText}><Text style={styles.bold}>Motif:</Text> {event.motifName}</Text>
          </View>
        ))}
      </View>

      {/* Pre-Event Preparation Checklist */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Event Coordination Checklist</Text>
        <Text style={styles.subtitle}>Tap tasks to toggle completion status</Text>

        {checklist.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.checkItem, item.completed && styles.checkItemCompleted]}
            onPress={() => toggleTask(item.id)}
          >
            <View style={[styles.checkbox, item.completed && styles.checkboxDone]}>
              {item.completed && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <View style={styles.taskTextContainer}>
              <Text style={[styles.taskTitle, item.completed && styles.taskDoneTitle]}>
                {item.task}
              </Text>
              <Text style={styles.taskCategory}>{item.category}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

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

  section: { marginBottom: 24, gap: 10 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum },
  subtitle: { fontSize: 12, color: COLORS.gray, marginTop: -6, marginBottom: 6 },

  eventCard: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  eventType: { fontSize: 12, fontWeight: 'bold', color: COLORS.blush, textTransform: 'uppercase' },
  statusBadge: { backgroundColor: COLORS.soft, color: COLORS.rose, fontSize: 11, fontWeight: 'bold', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  clientName: { fontSize: 18, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  detailText: { fontSize: 13, color: COLORS.plum, marginTop: 2 },
  bold: { fontWeight: 'bold' },

  checkItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 14, padding: 14, elevation: 1 },
  checkItemCompleted: { backgroundColor: COLORS.soft },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: COLORS.blush, marginRight: 12, alignItems: 'center', justifyContent: 'center' },
  checkboxDone: { backgroundColor: COLORS.rose, borderColor: COLORS.rose },
  checkmark: { color: COLORS.white, fontWeight: 'bold', fontSize: 14 },
  taskTextContainer: { flex: 1 },
  taskTitle: { fontSize: 14, color: COLORS.plum, fontWeight: '600' },
  taskDoneTitle: { textDecorationLine: 'line-through', color: COLORS.gray },
  taskCategory: { fontSize: 11, color: COLORS.blush, marginTop: 2, textTransform: 'uppercase', fontWeight: 'bold' },
  bottomSpacer: { height: 60 },
});