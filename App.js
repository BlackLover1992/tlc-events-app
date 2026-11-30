import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import PackageCatalogScreen from './src/screens/PackageCatalogScreen';
import PackageDetailsScreen from './src/screens/PackageDetailsScreen';
import BookingScreen from './src/screens/BookingScreen';
import BookingDetailsScreen from './src/screens/BookingDetailsScreen';
import AgreementScreen from './src/screens/AgreementScreen';
import ContractScreen from './src/screens/ContractScreen';
import MyBookingsScreen from './src/screens/MyBookingsScreen';
import MyBookingDetailScreen from './src/screens/MyBookingDetailScreen';
import AdminDashboardScreen from './src/screens/AdminDashboardScreen';
import StaffDashboardScreen from './src/screens/StaffDashboardScreen';
import DesktopNav from './src/components/DesktopNav';
import { useResponsive } from './src/useResponsive';
import {
  fetchBookings,
  createBooking,
  updateBooking as updateBookingRow,
} from './src/bookingsApi';
import { signOut, restoreSession } from './src/authApi';
import { COLORS } from './src/theme';

// Screens not redesigned yet: on desktop they sit in a centered, narrower column
const NARROW_ROUTES = [
  'PACKAGES',
  'PACKAGE_DETAILS',
  'BOOKING',
  'BOOKING_DETAILS',
  'AGREEMENT',
  'CONTRACT',
];

export default function App() {
  const { isWide } = useResponsive();
  const [route, setRoute] = useState('LOGIN');
  const [user, setUser] = useState(null);
  const [navigationData, setNavigationData] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [checking, setChecking] = useState(true);

  const handleLogin = (u) => {
    setUser(u);
    if (u.role === 'Admin') {
      setRoute('ADMIN_DASHBOARD');
    } else if (u.role === 'Staff') {
      setRoute('STAFF_DASHBOARD');
    } else {
      setRoute('DASHBOARD');
    }
  };

  // On startup, restore a saved login so people stay signed in
  useEffect(() => {
    let alive = true;
    (async () => {
      const { user: restored } = await restoreSession();
      if (!alive) return;
      if (restored) handleLogin(restored);
      setChecking(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const loadBookings = async () => {
    const { bookings: list, error } = await fetchBookings();
    if (error) {
      console.warn('Could not load bookings:', error.message);
      return;
    }
    setBookings(list);
  };

  // Refresh whenever a screen that shows bookings is opened
  useEffect(() => {
    if (
      user &&
      ['MY_BOOKINGS', 'MY_BOOKING_DETAIL', 'ADMIN_DASHBOARD', 'STAFF_DASHBOARD'].includes(route)
    ) {
      loadBookings();
    }
  }, [user, route]);

  const navigate = (screenName, data = null) => {
    if (screenName === 'LOGIN') {
      // Logging out: end the session and clear everything in memory
      signOut();
      setUser(null);
      setBookings([]);
    }
    setRoute(screenName);
    setNavigationData(data);
  };

  const addBooking = async (b) => {
    const { booking, error } = await createBooking(b);
    if (error) return { error };
    setBookings((prev) => [...prev, booking]);
    return { booking };
  };

  const updateBooking = async (dbId, fields) => {
    const { booking, error } = await updateBookingRow(dbId, fields);
    if (error) return { error };
    setBookings((prev) => prev.map((b) => (b.dbId === dbId ? booking : b)));
    return { booking };
  };

  if (checking) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: COLORS.pearl }]}>
        <Text style={styles.splashBrand}>TLC</Text>
        <ActivityIndicator color={COLORS.rose} />
      </View>
    );
  }

  const narrow = isWide && NARROW_ROUTES.includes(route);

  return (
    <View style={[styles.container, { backgroundColor: COLORS.pearl }]}>
      <StatusBar style="auto" backgroundColor={COLORS.blush} />

      {isWide && user && route !== 'LOGIN' && (
        <DesktopNav user={user} route={route} onNavigate={navigate} />
      )}

      <View style={[styles.body, narrow && styles.narrow]}>
        {route === 'LOGIN' && (
          <LoginScreen onLogin={handleLogin} />
        )}

        {/* CLIENT ROUTES */}
        {route === 'DASHBOARD' && user && (
          <DashboardScreen user={user} onNavigate={navigate} />
        )}

        {route === 'MY_BOOKINGS' && user && (
          <MyBookingsScreen user={user} bookings={bookings} onNavigate={navigate} />
        )}

        {route === 'MY_BOOKING_DETAIL' && navigationData && user && (
          <MyBookingDetailScreen
            user={user}
            booking={navigationData}
            bookings={bookings}
            onNavigate={navigate}
          />
        )}

        {route === 'PACKAGES' && user && (
          <PackageCatalogScreen onNavigate={navigate} />
        )}

        {route === 'PACKAGE_DETAILS' && navigationData && user && (
          <PackageDetailsScreen
            package={navigationData}
            user={user}
            onNavigate={navigate}
            onBack={() => navigate('PACKAGES')}
          />
        )}

        {route === 'BOOKING' && navigationData && user && (
          <BookingScreen
            data={navigationData}
            user={user}
            onNavigate={navigate}
            onAddBooking={addBooking}
            onBack={() => navigate('PACKAGE_DETAILS', navigationData.package)}
          />
        )}

        {route === 'BOOKING_DETAILS' && navigationData && user && (
          <BookingDetailsScreen
            data={navigationData}
            user={user}
            onNavigate={navigate}
            onBack={() => navigate('BOOKING', navigationData)}
          />
        )}

        {route === 'AGREEMENT' && navigationData && user && (
          <AgreementScreen
            data={navigationData}
            user={user}
            onNavigate={navigate}
            onBack={() => navigate('BOOKING_DETAILS', navigationData)}
          />
        )}

        {route === 'CONTRACT' && navigationData && user && (
          <ContractScreen
            data={navigationData}
            user={user}
            onNavigate={navigate}
          />
        )}

        {/* ADMIN ROUTE */}
        {route === 'ADMIN_DASHBOARD' && user && (
          <AdminDashboardScreen
            user={user}
            bookings={bookings}
            onUpdateBooking={updateBooking}
            onRefresh={loadBookings}
            onNavigate={navigate}
          />
        )}

        {/* STAFF ROUTE */}
        {route === 'STAFF_DASHBOARD' && user && (
          <StaffDashboardScreen
            user={user}
            bookings={bookings}
            onUpdateBooking={updateBooking}
            onRefresh={loadBookings}
            onNavigate={navigate}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  body: { flex: 1 },
  narrow: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  splashBrand: { fontSize: 56, fontWeight: 'bold', color: COLORS.rose, letterSpacing: 3, marginBottom: 16 },
});