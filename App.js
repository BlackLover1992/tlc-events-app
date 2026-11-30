import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { useState } from 'react';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import PackageCatalogScreen from './src/screens/PackageCatalogScreen';
import PackageDetailsScreen from './src/screens/PackageDetailsScreen';
import BookingScreen from './src/screens/BookingScreen';
import AgreementScreen from './src/screens/AgreementScreen';
import ContractScreen from './src/screens/ContractScreen';
import { COLORS } from './src/theme';

export default function App() {
  const [currentRoute, setCurrentRoute] = useState('LOGIN');
  const [user, setUser] = useState(null);
  const [navData, setNavData] = useState(null);

  const navigate = (screenName, data = null) => {
    setCurrentRoute(screenName);
    if (data) setNavData(data);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="auto" backgroundColor={COLORS.blush} />
      {currentRoute === 'LOGIN' && <LoginScreen onLogin={(u) => { setUser(u); navigate('DASHBOARD'); }} />}
      {currentRoute === 'DASHBOARD' && <DashboardScreen user={user} onNavigate={navigate} />}
      {currentRoute === 'PACKAGES' && <PackageCatalogScreen onNavigate={navigate} />}
      {currentRoute === 'PACKAGE_DETAILS' && <PackageDetailsScreen package={navData} onNavigate={navigate} onBack={() => navigate('PACKAGES')} />}
      {currentRoute === 'BOOKING' && <BookingScreen data={navData} onNavigate={navigate} onBack={() => navigate('PACKAGE_DETAILS', navData.package)} />}
      {currentRoute === 'AGREEMENT' && <AgreementScreen data={navData} user={user} onNavigate={navigate} onBack={() => navigate('BOOKING', navData)} />}
      {currentRoute === 'CONTRACT' && <ContractScreen data={navData} user={user} onNavigate={navigate} />}
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1 } });