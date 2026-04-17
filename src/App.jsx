import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import TrackCommute from './pages/TrackCommute';
import TripHistory from './pages/TripHistory';
import AdminDashboard from './pages/AdminDashboard';
import Navbar from './components/Navbar';

export default function App() {
  return (
    <div>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/track" element={<TrackCommute />} />
        <Route path="/history" element={<TripHistory />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </div>
  );
}