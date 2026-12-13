import { useEffect, useState } from 'react';
import { session } from './api.js';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';

export default function App() {
  const [user, setUser] = useState(() => (session.token() ? session.user() : null));

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('chargeway:logout', onLogout);
    return () => window.removeEventListener('chargeway:logout', onLogout);
  }, []);

  const signIn = ({ token, user: u }) => {
    session.save(token, u);
    setUser(u);
  };

  const signOut = () => {
    session.clear();
    setUser(null);
  };

  const updateUser = (u) => {
    session.updateUser(u);
    setUser(u);
  };

  return user ? <Dashboard user={user} onSignOut={signOut} onUserChange={updateUser} /> : <Login onSignIn={signIn} />;
}
