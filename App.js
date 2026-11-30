import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { useState } from 'react';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import PackageCatalogScreen from './src/screens/PackageCatalogScreen';
import PackageDetailsScreen from './src/screens/PackageDetailsScreen';
import BookingScreen from './src/screens/BookingScreen';
import BookingDetailsScreen from './src/screens/BookingDetailsScreen';
import AgreementScreen from './src/screens/AgreementScreen';
import ContractScreen from './src/screens/ContractScreen';
import MyBookingsScreen from './src/screens/MyBookingsScreen';
import AdminDashboardScreen from './src/screens/AdminDashboardScreen';
import StaffDashboardScreen from './src/screens/StaffDashboardScreen';
import { SAMPLE_BOOKINGS } from './src/data';
import { COLORS } from './src/theme';

export default function App() {
  const [route, setRoute] = useState('LOGIN');
  const [user, setUser] = useState(null);
  const [navigationData, setNavigationData] = useState(null);
  const [bookings, setBookings] = useState(SAMPLE_BOOKINGS);

  const navigate = (screenName, data = null) => {
    setRoute(screenName);
    setNavigationData(data);
  };

  const addBooking = (b) =>
    setBookings((prev) => [...prev, { ...b, id: `BK-${1001 + prev.length}` }]);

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

  return (
    <View style={[styles.container, { backgroundColor: COLORS.pearl }]}>
      <StatusBar style="auto" backgroundColor={COLORS.blush} />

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
        <AdminDashboardScreen user={user} onNavigate={navigate} />
      )}

      {/* STAFF ROUTE */}
      {route === 'STAFF_DASHBOARD' && user && (
        <StaffDashboardScreen user={user} onNavigate={navigate} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});