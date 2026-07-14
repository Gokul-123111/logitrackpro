import React, { useState } from 'react';
import { LogOut, Bell, Shield, Truck, User, Sun, Moon, Menu, X } from 'lucide-react';
import { User as UserType, Notification } from '../types';

interface NavbarProps {
  user: UserType | null;
  notifications: Notification[];
  onMarkNotificationsRead: () => void;
  onLogout: () => void;
  currentView: string;
  onNavigate: (view: string) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export default function Navbar({
  user,
  notifications,
  onMarkNotificationsRead,
  onLogout,
  currentView,
  onNavigate,
  darkMode,
  onToggleDarkMode,
}: NavbarProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const unreadNotifications = notifications.filter(n => !n.read);

  const getNavLinks = () => {
    if (!user) {
      return [
        { id: 'home', label: 'Home' },
        { id: 'track-public', label: 'Track Shipment' },
        { id: 'login', label: 'Client Portal' },
      ];
    }
    if (user.role === 'admin') {
      return [
        { id: 'admin-dashboard', label: 'Overview' },
        { id: 'admin-shipments', label: 'Shipments' },
        { id: 'admin-vehicles', label: 'Fleet' },
        { id: 'admin-tickets', label: 'Tickets' },
      ];
    }
    if (user.role === 'customer') {
      return [
        { id: 'customer-dashboard', label: 'Dashboard' },
        { id: 'customer-book', label: 'Book Delivery' },
        { id: 'customer-history', label: 'My Cargo' },
        { id: 'customer-payments', label: 'Invoices' },
        { id: 'customer-chat', label: 'Support Room' },
      ];
    }
    if (user.role === 'driver') {
      return [
        { id: 'driver-dashboard', label: 'Task Room' },
        { id: 'driver-history', label: 'Deliveries Log' },
        { id: 'driver-profile', label: 'My Profile' },
      ];
    }
    return [];
  };

  const navLinks = getNavLinks();

  return (
    <nav className="sticky top-0 z-50 glass-panel bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border-b border-white/20 dark:border-white/10 shadow-sm transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('home')}>
            <div className="bg-gradient-to-tr from-blue-600 to-orange-500 p-2 rounded-xl text-white shadow-md">
              <Truck className="h-6 w-6" id="logo-icon" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-slate-900 dark:text-white">
              LogiTrack<span className="text-orange-500">Pro</span>
            </span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1 lg:space-x-3">
            {navLinks.map(link => (
              <button
                key={link.id}
                onClick={() => onNavigate(link.id)}
                className={`px-3 py-2 rounded-lg font-sans text-sm font-medium transition-colors cursor-pointer ${
                  currentView === link.id
                    ? 'bg-blue-600/15 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {link.label}
              </button>
            ))}
          </div>

          {/* Actions Menu */}
          <div className="hidden md:flex items-center space-x-3">
            {/* Theme Toggle */}
            <button
              onClick={onToggleDarkMode}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
              title="Toggle Theme"
            >
              {darkMode ? <Sun className="h-5 w-5 text-orange-400" /> : <Moon className="h-5 w-5 text-blue-600" />}
            </button>

            {/* Notification Dropdown Trigger */}
            {user && (
              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/50 relative transition-colors cursor-pointer"
                >
                  <Bell className="h-5 w-5" />
                  {unreadNotifications.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 bg-orange-500 rounded-full status-pulse"></span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 glass-card bg-white/90 dark:bg-slate-900/90 rounded-xl shadow-xl border border-white/40 dark:border-slate-800/40 py-2 z-50">
                    <div className="px-4 py-2 border-b border-slate-100/40 dark:border-slate-700/40 flex justify-between items-center">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">Notifications</span>
                      {unreadNotifications.length > 0 && (
                        <button
                          onClick={() => {
                            onMarkNotificationsRead();
                            setShowNotifications(false);
                          }}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-400 dark:text-slate-500">
                          No recent alerts.
                        </div>
                      ) : (
                        notifications.map(n => (
                          <div
                            key={n.id}
                            className={`p-3 border-b border-slate-100/30 dark:border-slate-700/30 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors ${
                              !n.read ? 'bg-blue-50/30 dark:bg-blue-950/10' : ''
                            }`}
                          >
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{n.title}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{n.message}</p>
                            <span className="text-[9px] text-slate-400 block mt-2">
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Profile Avatar & Quick Controls */}
            {user ? (
              <div className="flex items-center gap-3 pl-3 border-l border-slate-250 dark:border-slate-700">
                <div className="flex flex-col text-right">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">{user.name}</span>
                  <span className="text-[10px] text-slate-400 font-mono uppercase tracking-widest">{user.role}</span>
                </div>
                <div className="bg-gradient-to-tr from-blue-100 to-orange-100 dark:from-slate-700 dark:to-slate-800 p-2.5 rounded-full text-blue-600 dark:text-orange-400 border border-white/40 dark:border-slate-700 flex items-center justify-center">
                  <User className="h-4 w-4" />
                </div>
                <button
                  onClick={onLogout}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors cursor-pointer"
                  title="Logout Session"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => onNavigate('login')}
                className="bg-blue-600 hover:bg-blue-700 text-white font-sans font-medium text-sm px-5 py-2 rounded-lg transition-all shadow-sm hover:shadow hover:scale-[1.02] cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={onToggleDarkMode}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {darkMode ? <Sun className="h-5 w-5 text-orange-400" /> : <Moon className="h-5 w-5 text-blue-600" />}
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/20 dark:border-white/10 glass-panel bg-white/70 dark:bg-slate-900/70 backdrop-blur-md py-3 px-4 space-y-2">
          {navLinks.map(link => (
            <button
              key={link.id}
              onClick={() => {
                onNavigate(link.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                currentView === link.id
                  ? 'bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              {link.label}
            </button>
          ))}
          {user ? (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-3 px-4 py-2">
                <div className="bg-gradient-to-tr from-blue-100 to-orange-100 p-2 rounded-full">
                  <User className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{user.name}</div>
                  <div className="text-xs text-slate-400 font-mono uppercase">{user.role}</div>
                </div>
              </div>
              <button
                onClick={() => {
                  onLogout();
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-950/10 flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" /> Logout Session
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                onNavigate('login');
                setMobileMenuOpen(false);
              }}
              className="w-full bg-blue-600 text-white font-medium text-sm px-4 py-2.5 rounded-lg shadow-sm"
            >
              Sign In Portal
            </button>
          )}
        </div>
      )}
    </nav>
  );
}
