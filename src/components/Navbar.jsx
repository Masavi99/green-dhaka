import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav style={{ padding: '16px', background: '#0f172a', color: '#fff' }}>
      <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
        <strong>Dhaka Green Commute</strong>
        <Link style={{ color: 'white' }} to="/">Home</Link>
        <Link style={{ color: 'white' }} to="/track">Track</Link>
        <Link style={{ color: 'white' }} to="/history">History</Link>
        <Link style={{ color: 'white' }} to="/admin">Admin</Link>
      </div>
    </nav>
  );
}