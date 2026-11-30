import React from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { useResponsive } from '../useResponsive';
import { INCLUSION_CATALOG, LED_UNIT } from '../inclusions';

const PH = '#C4C4C4';
const digits = (v) => v.replace(/\D/g, '');
const decimal = (v) => v.replace(/[^0-9.]/g, '');

export default function InclusionsEditor({ value, onChange }) {
  const { isDesktop } = useResponsive();
  const set = (key, patch) => onChange({ ...value, [key]: { ...value[key], ...patch } });

  const includedCount = INCLUSION_CATALOG.filter((d) => value[d.key].status === 'included').length;
  const freebieCount = INCLUSION_CATALOG.filter((d) => value[d.key].status === 'freebie').length;

  return (
    <View>
      <View style={styles.grid}>
        {INCLUSION_CATALOG.map((def) => {
          const v = value[def.key];
          const on = v.status !== 'none';
          return (
            <View key={def.key} style={[styles.row, { width: isDesktop ? '49%' : '100%' }, on && styles.rowOn]}>
              <TouchableOpacity
                style={styles.line}
                activeOpacity={0.7}
                onPress={() => set(def.key, { status: v.status === 'included' ? 'none' : 'included' })}
              >
                <Text style={styles.box}>{v.status === 'included' ? '☑' : '☐'}</Text>
                <Text style={styles.label}>{def.label}</Text>
              </TouchableOpacity>

              {v.status !== 'included' && (
                <TouchableOpacity
                  style={styles.line}
                  activeOpacity={0.7}
                  onPress={() => set(def.key, { status: v.status === 'freebie' ? 'none' : 'freebie' })}
                >
                  <Text style={styles.boxSmall}>{v.status === 'freebie' ? '☑' : '☐'}</Text>
                  <Text style={styles.freebieText}>🎁 Offer as freebie</Text>
                </TouchableOpacity>
              )}

              {on && def.type === 'choice' && (
                <View style={styles.valueRow}>
                  {def.options.map((o) => (
                    <TouchableOpacity
                      key={o}
                      style={[styles.chip, v.choice === o && styles.chipActive]}
                      onPress={() => set(def.key, { choice: o })}
                    >
                      <Text style={[styles.chipText, v.choice === o && styles.chipTextActive]}>{o}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {on && def.type === 'qty' && (
                <View style={styles.valueRow}>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={PH}
                    value={v.qty}
                    onChangeText={(t) => set(def.key, { qty: digits(t) })}
                  />
                  <Text style={styles.unit}>{def.unit}</Text>
                </View>
              )}

              {on && def.type === 'size' && (
                <View style={styles.valueRow}>
                  <TextInput
                    style={styles.input}
                    keyboardType="decimal-pad"
                    placeholder="Width"
                    placeholderTextColor={PH}
                    value={v.width}
                    onChangeText={(t) => set(def.key, { width: decimal(t) })}
                  />
                  <Text style={styles.unit}>×</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="decimal-pad"
                    placeholder="Height"
                    placeholderTextColor={PH}
                    value={v.height}
                    onChangeText={(t) => set(def.key, { height: decimal(t) })}
                  />
                  <Text style={styles.unit}>{LED_UNIT}</Text>
                </View>
              )}

              {on && def.type === 'layers' && (
                <View style={styles.valueRow}>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={PH}
                    value={v.layers}
                    onChangeText={(t) => set(def.key, { layers: digits(t) })}
                  />
                  <Text style={styles.unit}>layer(s)</Text>
                </View>
              )}
            </View>
          );
        })}
      </View>
      <Text style={styles.summary}>
        ✓ {includedCount} included · 🎁 {freebieCount} freebie{freebieCount === 1 ? '' : 's'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  row: { backgroundColor: COLORS.white, borderRadius: 12, borderWidth: 1, borderColor: COLORS.soft, padding: 10 },
  rowOn: { borderColor: COLORS.rose, backgroundColor: '#FFF8FB' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  box: { fontSize: 20, color: COLORS.rose },
  boxSmall: { fontSize: 16, color: COLORS.gray },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.plum, flexShrink: 1 },
  freebieText: { fontSize: 12, color: COLORS.gray },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' },
  input: { backgroundColor: COLORS.soft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, minWidth: 70, fontSize: 14, color: COLORS.plum },
  unit: { fontSize: 13, color: COLORS.gray },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 14, backgroundColor: COLORS.soft },
  chipActive: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.plum },
  chipTextActive: { color: COLORS.white },
  summary: { fontSize: 13, color: COLORS.plum, fontWeight: '600', marginTop: 12 },
});