import { useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width } = useWindowDimensions();
  return { width, isWide: width >= 700, isDesktop: width >= 1024 };
}

// Column widths that leave room for a 12 to 16 px gap between items
export const colWidth = (cols) =>
  ({ 1: '100%', 2: '48%', 3: '31.5%', 4: '23.5%' }[cols] || '100%');