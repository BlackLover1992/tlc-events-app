import React from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { useResponsive, colWidth } from '../useResponsive';
import { getInclusionCatalog, LED_UNIT } from '../inclusions';

const PH = '#C4C4C4';
const BLANK = { status: 'none', choice: '', qty: '', width: '', height: '', layers: '' };
const digits = (v) => v.replace(/\D/g, '');
const decimal = (v) => v.replace(/[^0-9.]/g, '');

export default function InclusionsEditor({ value, onChange }) {
  const { isWide, isDesktop } = useResponsive();
  const width = colWidth(isDesktop ? 3 : isWide ? 2 : 1);

  // Hidden items only show if this package already uses them
  const shown = getInclusionCatalog().filter(
    (d) => d.active !== false || (value[d.key] && value[d.key].status !== 'none')
  );

  const set = (key, patch) => onChange({ ...value, [key]: { ...(value[key] || BLANK), ...patch } });

  const includedCount = shown.filter((d) => (value[d.key] || BLANK).status === 'included').length;
  const freebieCount = shown.filter((d) => (value[d.key] || BLANK).status === 'freebie').length;

  return (
    <View>
      <View style={styles.grid}>
        {shown.map((def) => {
          const v = value[def.key] || BLANK;
          const on = v.status !== 'none';
          return (
            <View key={def.key} style={[styles.row, { width }, on && styles.rowOn]}>
              <TouchableOpacity
                style={styles.main}
                activeOpacity={0.7}
                onPress={() => set(def.key, { status: v.status === 'included' ? 'none' : 'included' })}
              >
                <Text style={styles.box}>{v.status === 'included' ? '☑' : '☐'}</Text>
                <Text style={styles.label} numberOfLines={2}>{def.label}</Text>
              </TouchableOpacity>

              {v.status !== 'included' && (
                <TouchableOpacity
                  style={[styles.gift, v.status === 'freebie' && styles.giftOn]}
                  activeOpacity={0.7}
                  onPress={() => set(def.key, { status: v.status === 'freebie' ? 'none' : 'freebie' })}
                >
                  <Text style={[styles.giftText, v.status === 'freebie' && styles.giftTextOn]}>🎁 Freebie</Text>
                </TouchableOpacity>
              )}

              {on && def.type === 'choice' &&
                def.options.map((o) => (
                  <TouchableOpacity
                    key={o}
                    style={[styles.chip, v.choice === o && styles.chipActive]}
                    onPress={() => set(def.key, { choice: o })}
                  >
                    <Text style={[styles.chipText, v.choice === o && styles.chipTextActive]}>{o}</Text>
                  </TouchableOpacity>
                ))}

              {on && def.type === 'qty' && (
                <View style={styles.inline}>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={PH}
                    value={v.qty}
                    onChangeText={(t) => set(def.key, { qty: digits(t) })}
                  />
                  {def.unit ? <Text style={styles.unit}>{def.unit}</Text> : null}
                </View>
              )}

              {on && def.type === 'size' && (
                <View style={styles.inline}>
                  <TextInput
                    style={styles.input}
                    keyboardType="decimal-pad"
                    placeholder="W"
                    placeholderTextColor={PH}
                    value={v.width}
                    onChangeText={(t) => set(def.key, { width: decimal(t) })}
                  />
                  <Text style={styles.unit}>×</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="decimal-pad"
                    placeholder="H"
                    placeholderTextColor={PH}
                    value={v.height}
                    onChangeText={(t) => set(def.key, { height: decimal(t) })}
                  />
                  <Text style={styles.unit}>{LED_UNIT}</Text>
                </View>
              )}

              {on && def.type === 'layers' && (
                <View style={styles.inline}>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={PH}
                    value={v.layers}
                    onChangeText={(t) => set(def.key, { layers: digits(t) })}
                  />
                  <Text style={styles.unit}>layers</Text>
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.soft,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  rowOn: { borderColor: COLORS.rose, backgroundColor: '#FFF8FB' },
  main: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1, flexGrow: 1 },
  box: { fontSize: 17, color: COLORS.rose },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.plum, flexShrink: 1 },
  gift: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10, backgroundColor: COLORS.soft },
  giftOn: { backgroundColor: '#FFE9B0' },
  giftText: { fontSize: 11, color: COLORS.gray },
  giftTextOn: { color: '#7A5A10', fontWeight: '700' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  input: {
    backgroundColor: COLORS.soft,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    width: 54,
    fontSize: 13,
    color: COLORS.plum,
  },
  unit: { fontSize: 12, color: COLORS.gray },
  chip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, backgroundColor: COLORS.soft },
  chipActive: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipTextActive: { color: COLORS.white },
  summary: { fontSize: 12, color: COLORS.plum, fontWeight: '600', marginTop: 8 },
});