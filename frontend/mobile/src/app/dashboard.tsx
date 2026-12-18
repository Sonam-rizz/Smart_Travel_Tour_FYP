import UserDashboard from '../components/UserDashboard';
import AgencyDashboard from '../components/AgencyDashboard';
import { useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';

export default function DashboardRoute() {
  const [agency, setAgency] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void SecureStore.getItemAsync('smartTravelRole').then((role) => { setAgency(role === 'travel-agency'); setReady(true); });
  }, []);
  if (!ready) return null;
  return agency ? <AgencyDashboard /> : <UserDashboard />;
}
