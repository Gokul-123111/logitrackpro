import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Home from './components/Home';
import AuthPage from './components/AuthPage';
import CustomerDashboard from './components/CustomerDashboard';
import DriverDashboard from './components/DriverDashboard';
import AdminDashboard from './components/AdminDashboard';
import { User, Shipment, Invoice, Payment, SupportTicket, Notification } from './types';
import { RefreshCw } from 'lucide-react';

export default function App() {
  // Session States
  const [token, setToken] = useState<string | null>(localStorage.getItem('ltp_token'));
  const [user, setUser] = useState<User | null>(null);

  // Theme Setting
  const [darkMode, setDarkMode] = useState<boolean>(localStorage.getItem('ltp_dark') === 'true');

  // Roster States
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);

  // Navigation View Router
  const [currentView, setCurrentView] = useState<string>('home');
  const [loadingApp, setLoadingApp] = useState(true);

  // 1. Initial Session Loader
  useEffect(() => {
    loadUserSession();
  }, [token]);

  // 2. Dark Mode sync
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('ltp_dark', String(darkMode));
  }, [darkMode]);

  const loadUserSession = async () => {
    if (!token) {
      setUser(null);
      setLoadingApp(false);
      return;
    }

    try {
      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data);
        
        // Dynamic redirect to correct dashboard on login
        if (currentView === 'home' || currentView === 'login') {
          if (data.role === 'admin') setCurrentView('admin-dashboard');
          else if (data.role === 'customer') setCurrentView('customer-dashboard');
          else if (data.role === 'driver') setCurrentView('driver-dashboard');
        }
      } else {
        // Clear stale session
        handleLogout();
      }
    } catch {
      handleLogout();
    } finally {
      setLoadingApp(false);
    }
  };

  // Sync and load application database feeds
  useEffect(() => {
    if (user && token) {
      fetchApplicationData();
    } else {
      setShipments([]);
      setInvoices([]);
      setPayments([]);
      setTickets([]);
      setNotifications([]);
      setVehicles([]);
    }
  }, [user, token, currentView]);

  const fetchApplicationData = async () => {
    if (!token) return;
    const headers = { 'Authorization': `Bearer ${token}` };

    try {
      // 1. Load Shipments
      const shipRes = await fetch('/api/shipments', { headers });
      if (shipRes.ok) setShipments(await shipRes.json());

      // 2. Load Invoices
      const invRes = await fetch('/api/invoices', { headers });
      if (invRes.ok) setInvoices(await invRes.json());

      // 3. Load Payments
      const payRes = await fetch('/api/payments', { headers });
      if (payRes.ok) setPayments(await payRes.json());

      // 4. Load Tickets
      const tickRes = await fetch('/api/support-tickets', { headers });
      if (tickRes.ok) setTickets(await tickRes.json());

      // 5. Load Notifications
      const notRes = await fetch('/api/notifications', { headers });
      if (notRes.ok) setNotifications(await notRes.json());

      // 6. Load Vehicles (Admin/Driver only)
      if (user?.role === 'admin' || user?.role === 'driver') {
        const vehRes = await fetch('/api/vehicles', { headers });
        if (vehRes.ok) setVehicles(await vehRes.json());
      }

    } catch (err) {
      console.error('Error synchronizing database rosters', err);
    }
  };

  const handleLoginSuccess = (newToken: string, loggedUser: User) => {
    localStorage.setItem('ltp_token', newToken);
    setToken(newToken);
    setUser(loggedUser);

    // Initial routing
    if (loggedUser.role === 'admin') setCurrentView('admin-dashboard');
    else if (loggedUser.role === 'customer') setCurrentView('customer-dashboard');
    else if (loggedUser.role === 'driver') setCurrentView('driver-dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('ltp_token');
    setToken(null);
    setUser(null);
    setCurrentView('home');
  };

  const handleMarkNotificationsRead = async () => {
    if (!token) return;
    try {
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      fetchApplicationData(); // Re-sync notifications count
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  // Safe Navigation Router Guard
  const handleNavigate = (view: string) => {
    // If attempting to visit private client route without session
    if (!user && (view.startsWith('customer') || view.startsWith('admin') || view.startsWith('driver'))) {
      setCurrentView('login');
      return;
    }

    // Shield Admin Views
    if (view.startsWith('admin') && user?.role !== 'admin') {
      setCurrentView('home');
      return;
    }

    // Shield Customer Views
    if (view.startsWith('customer') && user?.role !== 'customer') {
      setCurrentView('home');
      return;
    }

    // Shield Driver Views
    if (view.startsWith('driver') && user?.role !== 'driver') {
      setCurrentView('home');
      return;
    }

    setCurrentView(view);
  };

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950/95 transition-colors duration-200 relative overflow-hidden">
      {/* Soft Ambient Frosted Glass Backdrop Accents */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-400/15 dark:bg-blue-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[10%] right-[-10%] w-[600px] h-[600px] bg-orange-300/15 dark:bg-orange-500/10 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute top-[40%] left-[25%] w-[400px] h-[400px] bg-purple-300/10 dark:bg-purple-600/5 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Dynamic Navbar */}
      <Navbar
        user={user}
        notifications={notifications}
        onMarkNotificationsRead={handleMarkNotificationsRead}
        onLogout={handleLogout}
        currentView={currentView}
        onNavigate={handleNavigate}
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
      />

      {/* Main Core Router Panel */}
      <main className="animate-fade-in">
        {loadingApp ? (
          <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center text-slate-500">
            <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mb-2" />
            <p className="text-sm font-semibold">Booting LogiTrack Pro Console...</p>
          </div>
        ) : (
          (() => {
            switch (currentView) {
              case 'home':
                return <Home onNavigate={handleNavigate} />;
              
              case 'track-public':
                return <Home onNavigate={handleNavigate} />; // Hero tracking acts as public tracker
              
              case 'login':
                return <AuthPage onLoginSuccess={handleLoginSuccess} onNavigate={handleNavigate} />;
              
              // ================= CUSTOMER CLIENT VIEWS =================
              case 'customer-dashboard':
              case 'customer-book':
              case 'customer-history':
              case 'customer-payments':
              case 'customer-chat':
                return (
                  <CustomerDashboard
                    token={token!}
                    user={user}
                    shipments={shipments}
                    invoices={invoices}
                    payments={payments}
                    tickets={tickets}
                    onRefreshData={fetchApplicationData}
                  />
                );

              // ================= DRIVER CARRIER OPERATOR VIEWS =================
              case 'driver-dashboard':
              case 'driver-history':
              case 'driver-profile':
                return (
                  <DriverDashboard
                    token={token!}
                    user={user}
                    shipments={shipments}
                    onRefreshData={fetchApplicationData}
                  />
                );

              // ================= CORPORATE CONTROL ADMIN VIEWS =================
              case 'admin-dashboard':
              case 'admin-shipments':
              case 'admin-vehicles':
              case 'admin-tickets':
                return (
                  <AdminDashboard
                    token={token!}
                    user={user}
                    shipments={shipments}
                    vehicles={vehicles}
                    onRefreshData={fetchApplicationData}
                  />
                );

              default:
                return <Home onNavigate={handleNavigate} />;
            }
          })()
        )}
      </main>
    </div>
  );
}
