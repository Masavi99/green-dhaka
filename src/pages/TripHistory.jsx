import { useEffect, useState } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase';

export default function TripHistory() {
  const [trips, setTrips] = useState([]);

  useEffect(() => {
    const fetchTrips = async () => {
      const q = query(collection(db, 'trips'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setTrips(data);
    };

    fetchTrips();
  }, []);

  return (
    <div style={{ padding: '40px' }}>
      <h2>Trip History</h2>
      {trips.map((trip) => (
        <div key={trip.id} style={{ border: '1px solid #ddd', padding: '16px', marginBottom: '12px', borderRadius: '8px' }}>
          <p><strong>Distance:</strong> {trip.distance_km} km</p>
          <p><strong>Mode:</strong> {trip.mode}</p>
          <p><strong>Earnings:</strong> {trip.earnings_bdt} BDT</p>
          <p><strong>Status:</strong> {trip.status}</p>
        </div>
      ))}
    </div>
  );
}