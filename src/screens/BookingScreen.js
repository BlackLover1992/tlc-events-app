import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS } from '../theme';
import { MOTIFS } from '../data';

export default function BookingScreen({ data, onNavigate, onBack }) {
  const [selectedMotif, setSelectedMotif] = useState(null);
  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);

  // Formats date to: Month Day, Year (e.g., December 25, 2025)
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

  const handleSubmit = () => {
    if (!selectedMotif) {
      Alert.alert('Please select a motif');
      return;
    }

    // Package the inquiry data with a "New Inquiry" status for the Admin/Staff
    const inquiryData = {
      ...data,
      motif: selectedMotif,
      eventDate: formatDate(date),
      status: 'New Inquiry',
    };

    Alert.alert(
      'Inquiry Submitted!',
      'Your booking inquiry has been successfully sent to the TLC Staff and Admin. You will be notified once your date and motif are confirmed.',
      [{ text: 'OK', onPress: () => onNavigate('DASHBOARD') }]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Text style={styles.back}>‹ Back to Packages</Text>
      </TouchableOpacity>

      <Text style={styles.header}>Select Event Date</Text>
      
      <TouchableOpacity style={styles.dateBtn} onPress={() => setShowPicker(true)}>
        <Text style={styles.dateText}>{formatDate(date)}</Text>
      </TouchableOpacity>

      {showPicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          minimumDate={new Date()}
          onChange={onChangeDate}
        />
      )}

      {showPicker && Platform.OS === 'ios' && (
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
            <Text style={[styles.cardText, selectedMotif?.id === m.id && styles.selectedText]}>{m.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.btn} onPress={handleSubmit}>
        <Text style={styles.btnText}>Submit Inquiry to TLC</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl },
  backBtn: { marginTop: 20, marginBottom: 10 },
  back: { fontSize: 16, color: COLORS.rose, fontWeight: 'bold' },
  header: { fontSize: 20, fontWeight: 'bold', color: COLORS.plum, marginBottom: 15 },
  dateBtn: { backgroundColor: 'white', padding: 18, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: COLORS.soft },
  dateText: { fontSize: 16, color: COLORS.plum, fontWeight: '600' },
  doneBtn: { backgroundColor: COLORS.blush, padding: 12, borderRadius: 10, alignItems: 'center', marginBottom: 15 },
  doneText: { color: 'white', fontWeight: 'bold' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  card: { padding: 15, backgroundColor: 'white', borderRadius: 10, width: '47%', borderWidth: 1, borderColor: COLORS.soft },
  selected: { backgroundColor: COLORS.rose, borderColor: COLORS.rose },
  cardText: { fontSize: 13, color: COLORS.plum, fontWeight: '600' },
  selectedText: { color: 'white' },
  btn: { backgroundColor: COLORS.rose, padding: 18, borderRadius: 10, alignItems: 'center', marginBottom: 40 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});