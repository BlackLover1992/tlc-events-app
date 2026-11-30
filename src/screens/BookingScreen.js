import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS } from '../theme';
import { MOTIFS } from '../data';
import { showAlert } from '../notify';

const toISODate = (d) => {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

export default function BookingScreen({ data, user, onNavigate, onBack, onAddBooking }) {
  const [selectedMotif, setSelectedMotif] = useState(null);
  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const formatDate = (d) => {
    return d.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const onChangeDate = (event, selectedDate) => {
    if (Platform.OS === 'android') setShowPicker(false);
    if (selectedDate) setDate(selectedDate);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!selectedMotif) {
      showAlert('Please select a motif');
      return;
    }

    setSubmitting(true);
    const pkg = data.package;
    const { error } = await onAddBooking({
      clientName: user.name,
      eventType: pkg.categoryName,
      packageName: pkg.name,
      motifName: selectedMotif.name,
      eventDate: toISODate(date),
      venue: 'To be confirmed',
      guestCount: null,
      totalAmount: pkg.price,
      downPaymentPaid: 0,
      status: 'New Inquiry',
      assignedStaff: 'Unassigned',
    });
    setSubmitting(false);

    if (error) {
      showAlert('Could not submit', 'Please check your connection and try again.');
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
        <Text style={styles.back}>‹ Back to Packages</Text>
      </TouchableOpacity>

      <Text style={styles.header}>Select Event Date</Text>

      {Platform.OS === 'web' ? (
        <input
          type="date"
          value={toISODate(date)}
          min={toISODate(new Date())}
          onChange={(e) => {
            if (e.target.value) setDate(new Date(`${e.target.value}T00:00:00`));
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
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          minimumDate={new Date()}
          onChange={onChangeDate}
        />
      )}

      {Platform.OS === 'ios' && showPicker && (
        <TouchableOpacity style={styles.doneBtn} onPress={() => setShowPicker(false)}>
          <Text style={styles.doneText}>Confirm Date</Text>
        </TouchableOpacity>
      )}

      <Text style={styles.header}>Select Motif</Text>
      <View style={styles.grid}>
        {MOTIFS.map((m) => (
          <TouchableOpacity
            key={m.id}
            style={[styles.card, selectedMotif?.id === m.id && styles.selected]}
            onPress={() => setSelectedMotif(m)}
          >
            <Text style={[styles.cardText, selectedMotif?.id === m.id && styles.selectedText]}>
              {m.name}
            </Text>
          </TouchableOpacity>
        ))}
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
  header: { fontSize: 20, fontWeight: 'bold', color: COLORS.plum, marginBottom: 15 },
  dateBtn: {
    backgroundColor: 'white',
    padding: 18,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.soft,
  },
  dateText: { fontSize: 16, color: COLORS.plum, fontWeight: '600' },
  doneBtn: { backgroundColor: COLORS.blush, padding: 12, borderRadius: 10, alignItems: 'center', marginBottom: 15 },
  doneText: { color: 'white', fontWeight: 'bold' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  card: {
    padding: 15,
    backgroundColor: 'white',
    borderRadius: 10,
    width: '47%',
    borderWidth: 1,
    borderColor: COLORS.soft,
  },
  selected: { backgroundColor: COLORS.rose, borderColor: COLORS.rose },
  cardText: { fontSize: 13, color: COLORS.plum, fontWeight: '600' },
  selectedText: { color: 'white' },
  btn: { backgroundColor: COLORS.rose, padding: 18, borderRadius: 10, alignItems: 'center', marginBottom: 40 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
});