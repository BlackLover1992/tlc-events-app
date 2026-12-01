import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { FREEBIE_RULE, listInclusions } from '../inclusions';
import { useResponsive } from '../useResponsive';

// eligible: undefined = just show the rule, true = freebies apply, false = forfeited
export default function InclusionsView({
  inclusions,
  eligible,
  onToggleEligible,
  busy,
  emptyText = 'Inclusions will be listed soon.',
}) {
  const { isWide } = useResponsive();
  const { included, freebies } = listInclusions(inclusions);
  if (included.length === 0 && freebies.length === 0) {
    return <Text style={styles.empty}>{emptyText}</Text>;
  }
  const forfeited = eligible === false;
  const itemWidth = isWide ? '48%' : '100%';

  return (
    <View>
      {included.length > 0 && (
        <View style={styles.block}>
          <Text style={styles.heading}>✓ What's included</Text>
          <View style={styles.list}>
            {included.map((r) => (
              <Text key={r.key} style={[styles.item, { width: itemWidth }]}>
                • {r.label}
                {r.detail ? <Text style={styles.detail}> — {r.detail}</Text> : null}
              </Text>
            ))}
          </View>
        </View>
      )}

      {freebies.length > 0 && (
        <View style={styles.freebieBox}>
          <Text style={styles.freebieHeading}>🎁 Freebies</Text>
          <View style={styles.list}>
            {freebies.map((r) => (
              <Text key={r.key} style={[styles.item, { width: itemWidth }, forfeited && styles.struck]}>
                • {r.label}
                {r.detail ? <Text style={styles.detail}> — {r.detail}</Text> : null}
              </Text>
            ))}
          </View>
          <Text style={[styles.rule, eligible === true && styles.ruleGood, forfeited && styles.ruleBad]}>
            {eligible === true
              ? '✓ Freebies apply to this booking.'
              : forfeited
              ? 'Freebies do not apply to this booking because the package was customized.'
              : FREEBIE_RULE}
          </Text>

          {onToggleEligible && (
            <View style={styles.toggleRow}>
              <TouchableOpacity
                style={[styles.chip, eligible !== false && styles.chipActive, busy && styles.dim]}
                disabled={busy}
                onPress={() => onToggleEligible(true)}
              >
                <Text style={[styles.chipText, eligible !== false && styles.chipTextActive]}>
                  Full package: freebies apply
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.chip, eligible === false && styles.chipActive, busy && styles.dim]}
                disabled={busy}
                onPress={() => onToggleEligible(false)}
              >
                <Text style={[styles.chipText, eligible === false && styles.chipTextActive]}>
                  Customized: freebies forfeited
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 13, color: COLORS.gray, fontStyle: 'italic' },
  block: { marginBottom: 10 },
  heading: { fontSize: 14, fontWeight: 'bold', color: COLORS.plum, marginBottom: 4 },
  list: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  item: { fontSize: 13, color: COLORS.plum, marginBottom: 2, lineHeight: 18 },
  detail: { color: COLORS.gray },
  struck: { textDecorationLine: 'line-through', color: COLORS.gray },
  freebieBox: { backgroundColor: '#FFF4DB', borderRadius: 10, padding: 10 },
  freebieHeading: { fontSize: 14, fontWeight: 'bold', color: '#7A5A10', marginBottom: 4 },
  rule: { fontSize: 12, color: '#7A5A10', marginTop: 6, lineHeight: 16 },
  ruleGood: { color: '#2F7A4D', fontWeight: '600' },
  ruleBad: { color: '#B04A4A', fontWeight: '600' },
  toggleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: COLORS.white },
  chipActive: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipTextActive: { color: COLORS.white },
  dim: { opacity: 0.5 },
});