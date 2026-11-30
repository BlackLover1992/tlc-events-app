import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, TextInput, Alert } from 'react-native';
import { COLORS } from '../theme';

export default function BookingDetailsScreen({ data, onNavigate, onBack }) {
  const [form, setForm] = useState({ venue: '', guests: '', requests: '' });

  const handleFinalize = () => {
    if (!form.venue || !form.guests) {
      Alert.alert('Please fill in the venue and number of guests');
      return;
    }
    onNavigate('AGREEMENT', { ...data, ...form });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Text style={styles.back}>‹ Back</Text>
      </TouchableOpacity>

      <Text style={styles.header}>Event Details</Text>
      <Text style={styles.subHeader}>Please provide the final details for your event.</Text>

      <TextInput 
        style={styles.input} 
        placeholder="Venue / Address" 
        onChangeText={(v) => setForm({ ...form, venue: v })} 
      />
      <TextInput 
        style={styles.input} 
        placeholder="Number of Guests" 
        keyboardType="numeric" 
        onChangeText={(v) => setForm({ ...form, guests: v })} 
      />
      <TextInput 
        style={[styles.input, { height: 100, textAlignVertical: 'top' }]} 
        placeholder="Special Requests (optional)" 
        multiline 
        onChangeText={(v) => setForm({ ...form, requests: v })} 
      />

      <TouchableOpacity style={styles.btn} onPress={handleFinalize}>
        <Text style={styles.btnText}>Finalize Booking</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pearl },
  backBtn: { marginTop: 20, marginBottom: 10 },
  back: { fontSize: 16, color: COLORS.rose, fontWeight: 'bold' },
  header: { fontSize: 24, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  subHeader: { fontSize: 14, color: COLORS.gray, marginBottom: 20 },
  input: { backgroundColor: 'white', padding: 15, borderRadius: 10, marginBottom: 15, color: COLORS.plum },
  btn: { backgroundColor: COLORS.rose, padding: 18, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});