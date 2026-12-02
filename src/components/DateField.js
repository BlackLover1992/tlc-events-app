import React, { useState } from 'react';
import { Platform, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS } from '../theme';

export const toISO = (d) => {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

export const fromISO = (s) => new Date(`${s}T00:00:00`);

export const prettyISO = (s) =>
  fromISO(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// Counts both the first and the last day
export const daysBetween = (a, b) => Math.round((fromISO(b) - fromISO(a)) / 86400000) + 1;

export const addDaysISO = (s, n) => {
  const d = fromISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

export default function DateField({ label, value, min, onChange }) {
  const [show, setShow] = useState(false);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.wrap}>
        <Text style={styles.label}>{label}</Text>
        <input
          type="date"
          value={value}
          min={min}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
          style={{
            backgroundColor: COLORS.soft,
            padding: 10,
            borderRadius: 8,
            border: 'none',
            fontSize: 14,
            color: COLORS.plum,
            width: '100%',
            boxSizing: 'border-box',
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity style={styles.btn} onPress={() => setShow(true)}>
        <Text style={styles.btnText}>{prettyISO(value)}</Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={fromISO(value)}
          mode="date"
          display="default"
          minimumDate={min ? fromISO(min) : undefined}
          onChange={(event, selected) => {
            if (Platform.OS === 'android') setShow(false);
            if (selected) onChange(toISO(selected));
          }}
        />
      )}
      {Platform.OS === 'ios' && show && (
        <TouchableOpacity style={styles.done} onPress={() => setShow(false)}>
          <Text style={styles.doneText}>Done</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: 140 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.plum, marginBottom: 4 },
  btn: { backgroundColor: COLORS.soft, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 11 },
  btnText: { fontSize: 14, color: COLORS.plum, fontWeight: '600' },
  done: { backgroundColor: COLORS.blush, borderRadius: 8, padding: 8, alignItems: 'center', marginTop: 6 },
  doneText: { color: 'white', fontWeight: 'bold' },
});