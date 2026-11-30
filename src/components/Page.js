import React from 'react';
import { View, ScrollView } from 'react-native';
import { COLORS } from '../theme';
import { useResponsive } from '../useResponsive';

// Scrolling page with content centered at a maximum width
export default function Page({ children, maxWidth = 1100 }) {
  const { isWide } = useResponsive();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.pearl }}
      contentContainerStyle={{ alignItems: 'center', padding: isWide ? 32 : 20 }}
    >
      <View style={{ width: '100%', maxWidth }}>{children}</View>
    </ScrollView>
  );
}