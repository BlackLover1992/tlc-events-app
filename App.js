import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Text, ActivityIndicator, AppState, Platform } from 'react-native';
import { useState, useEffect, useRef } from 'react';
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
import RentalsScreen from './src/screens/RentalsScreen';
import RentalsManageScreen from './src/screens/RentalsManageScreen';
import AdminDashboardScreen from './src/screens/AdminDashboardScreen';
import StaffDashboardScreen from './src/screens/StaffDashboardScreen';
import DesktopNav from './src/components/DesktopNav';
import StaffTabs from './src/components/StaffTabs';
import { useResponsive } from './src/useResponsive';
import {
  fetchBookings,
  createBooking,
  updateBooking as updateBookingRow,
} from './src/bookingsApi';
import {
  fetchPackages,
  fetchMotifs,
  fetchChanges,
  fetchCategories,
  fetchInclusionItems,
} from './src/catalogApi';
import { fetchRentalItems, fetchRentalRequests } from './src/rentalsApi';
import { fetchTaskCounts, fetchTemplates } from './src/tasksApi';
import { fetchTeam } from './src/teamApi';
import { CatalogContext } from './src/CatalogContext';
import { setInclusionCatalog } from './src/inclusions';
import { signOut, restoreSession } from './src/authApi';
import { showAlert } from './src/notify';
import { COLORS } from './src/theme';

// Sign out after this much time with no use (5 minutes)
const IDLE_MS = 5 * 60 * 1000;

// Screens not redesigned yet: on desktop they sit in a centered, narrower column
const NARROW_ROUTES = ['BOOKING', 'BOOKING_DETAILS', 'AGREEMENT', 'CONTRACT'];

const CATALOG_ROUTES = [
  'PACKAGES',
  'PACKAGE_DETAILS',
  'BOOKING',
  'MY_BOOKING_DETAIL',
  'ADMIN_DASHBOARD',
  'STAFF_DASHBOARD',
];
const BOOKING_ROUTES = ['MY_BOOKINGS', 'MY_BOOKING_DETAIL', 'ADMIN_DASHBOARD', 'STAFF_DASHBOARD'];
const RENTAL_ROUTES = ['RENTALS', 'RENTALS_MANAGE', 'ADMIN_DASHBOARD', 'STAFF_DASHBOARD'];
const STAFF_BAR_ROUTES = ['ADMIN_DASHBOARD', 'STAFF_DASHBOARD', 'RENTALS_MANAGE'];

export default function App() {
  const { isWide } = useResponsive();
  const [route, setRoute] = useState('LOGIN');
  const [user, setUser] = useState(null);
  const [navigationData, setNavigationData] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [packages, setPackages] = useState([]);
  const [motifs, setMotifs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [inclusionItems, setInclusionItems] = useState([]);
  const [changes, setChanges] = useState([]);
  const [rentalItems, setRentalItems] = useState([]);
  const [rentalRequests, setRentalRequests] = useState([]);
  const [taskCounts, setTaskCounts] = useState({});
  const [team, setTeam] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [checking, setChecking] = useState(true);
  const lastActive = useRef(Date.now());

  const markActive = () => {
    lastActive.current = Date.now();
  };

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

  // Ends the session and clears everything held in memory
  const doLogout = () => {
    signOut();
    setUser(null);
    setBookings([]);
    setPackages([]);
    setMotifs([]);
    setCategories([]);
    setInclusionItems([]);
    setChanges([]);
    setRentalItems([]);
    setRentalRequests([]);
    setTaskCounts({});
    setTeam([]);
    setTemplates([]);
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

  // Idle logout: sign out after 5 minutes without any taps, clicks, typing or scrolling
  useEffect(() => {
    if (!user) return undefined;
    markActive();

    const check = () => {
      if (Date.now() - lastActive.current >= IDLE_MS) {
        doLogout();
        setRoute('LOGIN');
        setNavigationData(null);
        showAlert('Signed out', 'You were signed out after 5 minutes of inactivity. Please log in again.');
      }
    };

    const timer = setInterval(check, 10000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });

    let removeWeb = () => {};
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const events = ['mousedown', 'mousemove', 'keydown', 'touchstart', 'scroll', 'wheel'];
      events.forEach((e) => window.addEventListener(e, markActive, true));
      removeWeb = () => events.forEach((e) => window.removeEventListener(e, markActive, true));
    }

    return () => {
      clearInterval(timer);
      sub.remove();
      removeWeb();
    };
  }, [user]);

  const loadBookings = async () => {
    const { bookings: list, error } = await fetchBookings();
    if (error) {
      console.warn('Could not load bookings:', error.message);
      return;
    }
    setBookings(list);
  };

  const loadCatalog = async () => {
    const [p, m, c, i] = await Promise.all([
      fetchPackages(),
      fetchMotifs(),
      fetchCategories(),
      fetchInclusionItems(),
    ]);
    if (p.error) console.warn('Could not load packages:', p.error.message);
    else setPackages(p.packages);
    if (m.error) console.warn('Could not load motifs:', m.error.message);
    else setMotifs(m.motifs);
    if (c.error) console.warn('Could not load categories:', c.error.message);
    else setCategories(c.categories);
    if (i.error) console.warn('Could not load inclusion items:', i.error.message);
    else {
      setInclusionCatalog(i.items);
      setInclusionItems(i.items);
    }

    if (user && (user.role === 'Admin' || user.role === 'Staff')) {
      const ch = await fetchChanges();
      if (ch.error) console.warn('Could not load changes:', ch.error.message);
      else setChanges(ch.changes);
    }
  };

  const loadRentals = async () => {
    const [it, rq] = await Promise.all([fetchRentalItems(), fetchRentalRequests()]);
    if (it.error) console.warn('Could not load rental items:', it.error.message);
    else setRentalItems(it.items);
    if (rq.error) console.warn('Could not load rental requests:', rq.error.message);
    else setRentalRequests(rq.requests);
  };

  const loadTasks = async () => {
    const { counts, error } = await fetchTaskCounts();
    if (error) console.warn('Could not load checklist progress:', error.message);
    else setTaskCounts(counts);
  };

  const loadTeam = async () => {
    if (!user || user.role !== 'Admin') return;
    const { team: list, error } = await fetchTeam();
    if (error) console.warn('Could not load the team:', error.message);
    else setTeam(list);
  };

  const loadTemplates = async () => {
    if (!user || user.role !== 'Admin') return;
    const { templates: list, error } = await fetchTemplates();
    if (error) console.warn('Could not load the checklist template:', error.message);
    else setTemplates(list);
  };

  const refreshAll = () => {
    loadBookings();
    loadCatalog();
    loadRentals();
    loadTasks();
    loadTeam();
    loadTemplates();
  };

  useEffect(() => {
    if (user && BOOKING_ROUTES.includes(route)) loadBookings();
  }, [user, route]);

  useEffect(() => {
    if (user && CATALOG_ROUTES.includes(route)) loadCatalog();
  }, [user, route]);

  useEffect(() => {
    if (user && RENTAL_ROUTES.includes(route)) loadRentals();
  }, [user, route]);

  useEffect(() => {
    if (user && (route === 'ADMIN_DASHBOARD' || route === 'STAFF_DASHBOARD')) loadTasks();
    if (user && route === 'ADMIN_DASHBOARD') {
      loadTeam();
      loadTemplates();
    }
  }, [user, route]);

  const navigate = (screenName, data = null) => {
    if (screenName === 'LOGIN') doLogout();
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
  const isStaffSide = !!user && (user.role === 'Admin' || user.role === 'Staff');
  const pendingRentals = rentalRequests.filter((r) => r.status === 'Requested').length;

  return (
    <CatalogContext.Provider value={{ categories, inclusionItems }}>
      <View
        style={[styles.container, { backgroundColor: COLORS.pearl }]}
        onStartShouldSetResponderCapture={() => {
          markActive();
          return false;
        }}
        onMoveShouldSetResponderCapture={() => {
          markActive();
          return false;
        }}
      >
        <StatusBar style="auto" backgroundColor={COLORS.blush} />

        {isWide && user && route !== 'LOGIN' && (
          <DesktopNav user={user} route={route} onNavigate={navigate} />
        )}

        {isStaffSide && STAFF_BAR_ROUTES.includes(route) && (
          <StaffTabs user={user} route={route} pendingRentals={pendingRentals} onNavigate={navigate} />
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

          {route === 'RENTALS' && user && (
            <RentalsScreen
              user={user}
              items={rentalItems}
              requests={rentalRequests}
              onReload={loadRentals}
              onNavigate={navigate}
            />
          )}

          {route === 'PACKAGES' && user && (
            <PackageCatalogScreen packages={packages} onNavigate={navigate} />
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
              motifs={motifs}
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
              packages={packages}
              motifs={motifs}
              changes={changes}
              team={team}
              templates={templates}
              taskCounts={taskCounts}
              onUpdateBooking={updateBooking}
              onRefresh={refreshAll}
              onReloadCatalog={loadCatalog}
              onReloadTasks={loadTasks}
              onReloadTemplates={loadTemplates}
              onNavigate={navigate}
            />
          )}

          {/* STAFF ROUTE */}
          {route === 'STAFF_DASHBOARD' && user && (
            <StaffDashboardScreen
              user={user}
              bookings={bookings}
              packages={packages}
              motifs={motifs}
              changes={changes}
              taskCounts={taskCounts}
              onUpdateBooking={updateBooking}
              onRefresh={refreshAll}
              onReloadCatalog={loadCatalog}
              onReloadTasks={loadTasks}
              onNavigate={navigate}
            />
          )}

          {/* ADMIN AND STAFF: RENTALS */}
          {route === 'RENTALS_MANAGE' && isStaffSide && (
            <RentalsManageScreen
              user={user}
              items={rentalItems}
              requests={rentalRequests}
              onReload={loadRentals}
            />
          )}
        </View>
      </View>
    </CatalogContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  body: { flex: 1 },
  narrow: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  splashBrand: { fontSize: 56, fontWeight: 'bold', color: COLORS.rose, letterSpacing: 3, marginBottom: 16 },
});