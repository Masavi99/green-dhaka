import React, { useState, useEffect } from 'react';
import { db } from './firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

function App() {
  const [tracking, setTracking] = useState(false);
  const [distance, setDistance] = useState(0); // in km
  const [lastPos, setLastPos] = useState(null);
  const [earnings, setEarnings] = useState(0);

  // Math: Calculate distance between two coordinates in KM
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  useEffect(() => {
    let watchId;
    if (tracking) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, speed } = pos.coords;
          
          // SPEED CHECK: If speed > 25km/h (approx 7m/s), ignore (User is in a car)
          if (speed && speed > 7) return; 

          if (lastPos) {
            const d = calculateDistance(lastPos.lat, lastPos.lng, latitude, longitude);
            if (d > 0.005) { // Only update if moved > 5 meters to avoid GPS jitter
              setDistance(prev => prev + d);
              setLastPos({ lat: latitude, lng: longitude });
            }
          } else {
            setLastPos({ lat: latitude, lng: longitude });
          }
        },
        (err) => console.error(err),
        { enableHighAccuracy: true }
      );
    }
    return () => navigator.geolocation.clearWatch(watchId);
  }, [tracking, lastPos]);

  useEffect(() => {
    // 5 BDT per KM, capped at 50 BDT
    const calculated = Math.min(distance * 5, 50);
    setEarnings(calculated.toFixed(2));
  }, [distance]);

  const stopCommute = async () => {
    setTracking(false);
    // Save to Firebase for Government monitoring
    await addDoc(collection(db, "trips"), {
      distance: distance.toFixed(2),
      earnings: earnings,
      timestamp: serverTimestamp(),
      status: "Verified"
    });
    alert("Commute Saved! Government will process your payment.");
  };

  return (
    <div style={{ textAlign: 'center', padding: '50px', fontFamily: 'Arial' }}>
      <h1>Dhaka Green Commute</h1>
      <div style={{ fontSize: '2rem', margin: '20px' }}>
        <p>Distance: <strong>{distance.toFixed(2)} km</strong></p>
        <p>Earnings: <strong style={{ color: 'green' }}>{earnings} BDT</strong></p>
      </div>

      {!tracking ? (
        <button onClick={() => setTracking(true)} style={btnStyle("#28a745")}>Start Commute</button>
      ) : (
        <button onClick={stopCommute} style={btnStyle("#dc3545")}>Stop & Claim</button>
      )}
    </div>
  );
}

const btnStyle = (bg) => ({
  padding: '20px 40px',
  fontSize: '1.5rem',
  backgroundColor: bg,
  color: 'white',
  border: 'none',
  borderRadius: '10px',
  cursor: 'pointer'
});

export default App;