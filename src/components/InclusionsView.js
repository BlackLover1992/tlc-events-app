import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { FREEBIE_RULE, listInclusions } from '../inclusions';

// eligible: undefined = just show the rule, true = freebies apply, false = forfeited
export default function InclusionsView({
  inclusions,
  eligible,
  onToggleEligible,
  busy,
  emptyText = 'Inclusions will be listed soon.',
}) {
  const { included, freebies } = listInclusions(inclusions);
  if (included.length === 0 && freebies.length === 0) {
    return <Text style={styles.empty}>{emptyText}</Text>;
  }
  const forfeited = eligible === false;

  return (
    <View>
      {included.length > 0 && (
        <View style={styles.block}>
          <Text style={styles.heading}>✓ What's included</Text>
          {included.map((r) => (
            <Text key={r.key} style={styles.item}>
              • {r.label}
              {r.detail ? <Text style={styles.detail}> — {r.detail}</Text> : null}
            </Text>
          ))}
        </View>
      )}

      {freebies.length > 0 && (
        <View style={styles.freebieBox}>
          <Text style={styles.freebieHeading}>🎁 Freebies</Text>
          {freebies.map((r) => (
            <Text key={r.key} style={[styles.item, forfeited && styles.struck]}>
              • {r.label}
              {r.detail ? <Text style={styles.detail}> — {r.detail}</Text> : null}
            </Text>
          ))}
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
  block: { marginBottom: 14 },
  heading: { fontSize: 15, fontWeight: 'bold', color: COLORS.plum, marginBottom: 6 },
  item: { fontSize: 14, color: COLORS.plum, marginBottom: 4, lineHeight: 20 },
  detail: { color: COLORS.gray },
  struck: { textDecorationLine: 'line-through', color: COLORS.gray },
  freebieBox: { backgroundColor: '#FFF4DB', borderRadius: 12, padding: 14 },
  freebieHeading: { fontSize: 15, fontWeight: 'bold', color: '#7A5A10', marginBottom: 6 },
  rule: { fontSize: 12, color: '#7A5A10', marginTop: 8, lineHeight: 17 },
  ruleGood: { color: '#2F7A4D', fontWeight: '600' },
  ruleBad: { color: '#B04A4A', fontWeight: '600' },
  toggleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: COLORS.white },
  chipActive: { backgroundColor: COLORS.rose },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.plum },
  chipTextActive: { color: COLORS.white },
  dim: { opacity: 0.5 },
});