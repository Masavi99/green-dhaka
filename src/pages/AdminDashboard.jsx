import { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTrips: 0,
    totalDistance: 0,
    totalRewards: 0,
    totalCO2: 0,
  });

  useEffect(() => {
    const loadStats = async () => {
      const tripSnapshot = await getDocs(collection(db, 'trips'));
      const trips = tripSnapshot.docs.map((doc) => doc.data());

      const totalTrips = trips.length;
      const totalDistance = trips.reduce((sum, t) => sum + (t.distance_km || 0), 0);
      const totalRewards = trips.reduce((sum, t) => sum + (t.earnings_bdt || 0), 0);
      const totalCO2 = trips.reduce((sum, t) => sum + (t.co2_saved_kg || 0), 0);
      const totalUsers = new Set(trips.map((t) => t.userId)).size;

      setStats({
        totalUsers,
        totalTrips,
        totalDistance,
        totalRewards,
        totalCO2,
      });
    };

    loadStats();
  }, []);

  return (
    <div style={{ padding: '40px' }}>
      <h1>Government Dashboard</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <Stat title="Active Users" value={stats.totalUsers} />
        <Stat title="Total Trips" value={stats.totalTrips} />
        <Stat title="Total Distance (km)" value={stats.totalDistance.toFixed(2)} />
        <Stat title="Rewards (BDT)" value={stats.totalRewards.toFixed(2)} />
        <Stat title="CO₂ Saved (kg)" value={stats.totalCO2.toFixed(2)} />
      </div>
    </div>
  );
}

function Stat({ title, value }) {
  return (
    <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
      <h3>{title}</h3>
      <p style={{ fontSize: '28px', fontWeight: 'bold' }}>{value}</p>
    </div>
  );
}