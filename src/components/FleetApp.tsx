import React, { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '../theme/ThemeContext';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { FleetDataProvider } from '../context/FleetDataContext';
import { AppStatusBar } from './AppStatusBar';
import { Screen } from './Screen';
import { BottomNav } from './BottomNav';
import { DashboardScreen } from '../screens/DashboardScreen';
import { FleetMapScreen } from '../screens/FleetMapScreen';
import { TripsScreen } from '../screens/TripsScreen';
import { AiInsightsScreen } from '../screens/AiInsightsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { VehiclesScreen } from '../screens/VehiclesScreen';
import { DriversScreen } from '../screens/DriversScreen';
import { MaintenanceScreen } from '../screens/MaintenanceScreen';
import { FinanceScreen } from '../screens/FinanceScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { SupportScreen } from '../screens/SupportScreen';
import { ShipmentsScreen } from '../screens/ShipmentsScreen';
import { AdminScreen } from '../screens/AdminScreen';
import { VehicleDetailScreen } from '../screens/VehicleDetailScreen';
import { DriverDetailScreen } from '../screens/DriverDetailScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { AuthScreen } from '../screens/AuthScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { RoleSelectScreen } from '../screens/RoleSelectScreen';
import { navForRoles } from '../config/navigation';
import type { Tab, Nav } from '../types/navigation';

function renderTab(tab: Tab, nav: Nav, onLogout: () => void | Promise<void>) {
  switch (tab) {
    case 'home':
      return <DashboardScreen nav={nav} />;
    case 'map':
      return <FleetMapScreen nav={nav} />;
    case 'trips':
      return <TripsScreen nav={nav} />;
    case 'vehicles':
      return <VehiclesScreen />;
    case 'drivers':
      return <DriversScreen />;
    case 'maintenance':
      return <MaintenanceScreen />;
    case 'finance':
      return <FinanceScreen />;
    case 'reports':
      return <ReportsScreen />;
    case 'support':
      return <SupportScreen />;
    case 'shipments':
      return <ShipmentsScreen />;
    case 'ai':
      return <AiInsightsScreen nav={nav} />;
    case 'admin':
      return <AdminScreen />;
    case 'profile':
      return <ProfileScreen onLogout={onLogout} />;
    default:
      return <DashboardScreen nav={nav} />;
  }
}

function FleetAppContent() {
  const { colors } = useTheme();
  const { phase, user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [detailView, setDetailView] = useState<{ type: 'vehicle' | 'driver'; id: string } | null>(null);

  const navItems = useMemo(() => navForRoles(user?.roles), [user?.roles]);
  const currentTab = navItems.some((i) => i.tab === activeTab) ? activeTab : 'home';

  const nav: Nav = {
    goTab: (t) => {
      setDetailView(null);
      setActiveTab(t);
    },
    openVehicle: (id) => setDetailView({ type: 'vehicle', id }),
    openDriver: (id) => setDetailView({ type: 'driver', id }),
  };

  const handleBack = () => setDetailView(null);

  let content: React.ReactNode;

  if (phase === 'loading') {
    content = <SplashScreen />;
  } else if (phase === 'onboarding') {
    content = <OnboardingScreen />;
  } else if (phase === 'auth') {
    content = <AuthScreen />;
  } else if (phase === 'role-select') {
    content = <RoleSelectScreen />;
  } else if (detailView?.type === 'vehicle') {
    content = (
      <Screen>
        <VehicleDetailScreen id={detailView.id} nav={nav} onBack={handleBack} />
      </Screen>
    );
  } else if (detailView?.type === 'driver') {
    content = (
      <Screen>
        <DriverDetailScreen id={detailView.id} nav={nav} onBack={handleBack} />
      </Screen>
    );
  } else {
    content = (
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <View style={styles.screenContainer}>{renderTab(currentTab, nav, logout)}</View>
        <BottomNav items={navItems} active={currentTab} onChange={setActiveTab} />
      </SafeAreaView>
    );
  }

  return (
    <>
      {phase !== 'loading' && <AppStatusBar />}
      {content}
    </>
  );
}

export function FleetApp() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <FleetDataProvider>
          <FleetAppContent />
        </FleetDataProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
  },
});
