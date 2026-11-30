import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS } from '../theme';
import { showAlert } from '../notify';

const toISODate = (d) => {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

export default function BookingScreen({ data, user, motifs = [], onNavigate, onBack, onAddBooking }) {
  const [selectedMotif, setSelectedMotif] = useState(null);
  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const iso = toISODate(date);
  const pkg = data.package;

  const formatDate = (d) =>
    d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  // Why a motif cannot be picked on the chosen date (null = it can)
  const blockedReason = (m) => {
    if (!m.available) return 'Unavailable';
    if (m.reservedDates.includes(iso)) return 'Reserved on this date';
    return null;
  };

  const changeDate = (next) => {
    setDate(next);
    if (selectedMotif) {
      const m = motifs.find((x) => x.id === selectedMotif.id);
      if (!m || !m.available || m.reservedDates.includes(toISODate(next))) setSelectedMotif(null);
    }
  };

  const onChangeDate = (event, selectedDate) => {
    if (Platform.OS === 'android') setShowPicker(false);
    if (selectedDate) changeDate(selectedDate);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!selectedMotif) {
      showAlert('Please select a motif');
      return;
    }
    if (blockedReason(selectedMotif)) {
      showAlert('Motif not available', 'Please choose another motif or another date.');
      return;
    }

    setSubmitting(true);
    const { error } = await onAddBooking({
      packageId: pkg.id,
      clientName: user.name,
      eventType: pkg.categoryName,
      packageName: pkg.name,
      motifName: selectedMotif.name,
      eventDate: iso,
      venue: 'To be confirmed',
      guestCount: null,
      totalAmount: pkg.price,
      downPaymentPaid: 0,
      status: 'New Inquiry',
      assignedStaff: 'Unassigned',
    });
    setSubmitting(false);

    if (error) {
      showAlert('Could not submit', error.message || 'Please check your connection and try again.');
      return;
    }

    showAlert(
      'Inquiry Submitted!',
      'Your inquiry has been sent to the TLC team. You will be notified once your date and motif are confirmed.',
      () => onNavigate('MY_BOOKINGS')
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Text style={styles.back}>‹ Back to Package</Text>
      </TouchableOpacity>

      <View style={styles.pkgBox}>
        <Text style={styles.pkgName}>{pkg.name}</Text>
        <Text style={styles.pkgPrice}>₱{pkg.price.toLocaleString()}</Text>
      </View>

      <Text style={styles.header}>Select Event Date</Text>

      {Platform.OS === 'web' ? (
        <input
          type="date"
          value={iso}
          min={toISODate(new Date())}
          onChange={(e) => {
            if (e.target.value) changeDate(new Date(`${e.target.value}T00:00:00`));
          }}
          style={{
            backgroundColor: 'white',
            padding: 18,
            borderRadius: 10,
            marginBottom: 15,
            border: `1px solid ${COLORS.soft}`,
            fontSize: 16,
            color: COLORS.plum,
            width: '100%',
            boxSizing: 'border-box',
          }}
        />
      ) : (
        <TouchableOpacity style={styles.dateBtn} onPress={() => setShowPicker(true)}>
          <Text style={styles.dateText}>{formatDate(date)}</Text>
        </TouchableOpacity>
      )}

      {Platform.OS !== 'web' && showPicker && (
        <DateTimePicker value={date} mode="date" display="default" minimumDate={new Date()} onChange={onChangeDate} />
      )}

      {Platform.OS === 'ios' && showPicker && (
        <TouchableOpacity style={styles.doneBtn} onPress={() => setShowPicker(false)}>
          <Text style={styles.doneText}>Confirm Date</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.header}>Select Motif</Text>
      {motifs.length === 0 && <Text style={styles.empty}>No motifs are available yet.</Text>}
      <View style={styles.grid}>
        {motifs.map((m) => {
          const reason = blockedReason(m);
          const selected = selectedMotif?.id === m.id;
          return (
            <TouchableOpacity
              key={m.id}
              disabled={!!reason}
              style={[styles.card, selected && styles.selected, !!reason && styles.blocked]}
              onPress={() => setSelectedMotif(m)}
            >
              <View style={styles.cardTop}>
                <View style={[styles.dot, { backgroundColor: m.color }]} />
                <Text style={[styles.cardText, selected && styles.selectedText]}>{m.name}</Text>
              </View>
              {reason ? <Text style={styles.reason}>{reason}</Text> : null}
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={[styles.btn, submitting && { opacity: 0.6 }]}
        onPress={handleSubmit}
        disabled={submitting}
      >
        <Text style={styles.btnText}>{submitting ? 'Submitting...' : 'Submit Inquiry to TLC'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl },
  backBtn: { marginTop: 20, marginBottom: 10 },
  back: { fontSize: 16, color: COLORS.rose, fontWeight: 'bold' },
  pkgBox: { backgroundColor: COLORS.soft, borderRadius: 12, padding: 14, marginBottom: 18 },
  pkgName: { fontSize: 17, fontWeight: 'bold', color: COLORS.plum },
  pkgPrice: { fontSize: 15, color: COLORS.rose, fontWeight: 'bold', marginTop: 2 },
  header: { fontSize: 20, fontWeight: 'bold', color: COLORS.plum, marginBottom: 15 },
  empty: { fontSize: 14, color: COLORS.gray, fontStyle: 'italic', marginBottom: 15 },
  dateBtn: { backgroundColor: 'white', padding: 18, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: COLORS.soft },
  dateText: { fontSize: 16, color: COLORS.plum, fontWeight: '600' },
  doneBtn: { backgroundColor: COLORS.blush, padding: 12, borderRadius: 10, alignItems: 'center', marginBottom: 15 },
  doneText: { color: 'white', fontWeight: 'bold' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  card: { padding: 15, backgroundColor: 'white', borderRadius: 10, width: '47%', borderWidth: 1, borderColor: COLORS.soft },
  selected: { backgroundColor: COLORS.rose, borderColor: COLORS.rose },
  blocked: { opacity: 0.45 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: COLORS.gray },
  cardText: { fontSize: 13, color: COLORS.plum, fontWeight: '600', flexShrink: 1 },
  selectedText: { color: 'white' },
  reason: { fontSize: 11, color: COLORS.gray, marginTop: 6 },
  btn: { backgroundColor: COLORS.rose, padding: 18, borderRadius: 10, alignItems: 'center', marginBottom: 40 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
});