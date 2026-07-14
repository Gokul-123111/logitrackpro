import React, { useState } from 'react';
import { Mail, Lock, User, Phone, Briefcase, MapPin, Key, KeyRound, ShieldAlert } from 'lucide-react';

interface AuthPageProps {
  onLoginSuccess: (token: string, user: any) => void;
  onNavigate: (view: string) => void;
}

export default function AuthPage({ onLoginSuccess, onNavigate }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<'customer' | 'driver' | 'admin'>('customer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [address, setAddress] = useState('');

  // Password Recovery Wizard States
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [recoveryStep, setRecoveryStep] = useState(1); // 1: Send request, 2: Reset form
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const [simulatedCode, setSimulatedCode] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      // Check if logged in user matches the selected role
      if (data.user.role !== role) {
        throw new Error(`The account is registered as a ${data.user.role.toUpperCase()}, not a ${role.toUpperCase()}.`);
      }

      onLoginSuccess(data.token, data.user);
    } catch (err: any) {
      setError(err.message || 'Server error, please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !name || !phone) {
      setError('All basic fields are required.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          name,
          phone,
          companyName,
          address,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      onLoginSuccess(data.token, data.user);
    } catch (err: any) {
      setError(err.message || 'Registration failed, please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail) return;
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: recoveryEmail }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to dispatch recovery code.');
      }

      setSimulatedCode(data.code);
      setRecoveryMessage(data.message);
      setRecoveryStep(2);
    } catch (err: any) {
      setError(err.message || 'Password reset error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryEmail || !recoveryCode || !newPassword) return;
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: recoveryEmail,
          code: recoveryCode,
          newPassword,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Password update failed.');
      }

      setRecoveryMessage('Your password was updated successfully! Please login.');
      setTimeout(() => {
        setShowRecovery(false);
        setIsLogin(true);
        setRecoveryStep(1);
        setRecoveryEmail('');
        setRecoveryCode('');
        setNewPassword('');
        setRecoveryMessage('');
      }, 3000);
    } catch (err: any) {
      setError(err.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  const fillMockCredentials = (selectedRole: 'admin' | 'customer' | 'driver') => {
    setRole(selectedRole);
    if (selectedRole === 'admin') {
      setEmail('admin@logitrack.com');
      setPassword('admin123');
    } else if (selectedRole === 'customer') {
      setEmail('customer@logitrack.com');
      setPassword('customer123');
    } else if (selectedRole === 'driver') {
      setEmail('driver1@logitrack.com');
      setPassword('driver123');
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-transparent px-4 py-12 transition-colors duration-200">
      <div className="max-w-md w-full space-y-8 glass-card p-8 rounded-2xl shadow-xl">
        
        {/* Top Header Logo style */}
        <div className="text-center">
          <h2 className="font-display font-extrabold text-3xl tracking-tight text-slate-900 dark:text-white">
            {showRecovery ? 'Recover Account' : isLogin ? 'Access Cargo Hub' : 'Register Carrier'}
          </h2>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {showRecovery
              ? 'Follow the steps to reset pass credentials'
              : isLogin
              ? 'Sign in to monitor schedules and book transits'
              : 'Create a corporate or client delivery account'}
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-start gap-2 animate-fade-in font-medium">
            <ShieldAlert className="h-4.5 w-4.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* ================= PASSWORD RECOVERY VIEW ================= */}
        {showRecovery ? (
          <div className="space-y-4">
            {recoveryMessage && (
              <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-xl text-xs text-blue-700 dark:text-blue-300">
                {recoveryMessage}
                {simulatedCode && (
                  <p className="mt-2 text-sm font-mono font-bold">
                    Code: <span className="bg-white dark:bg-slate-950 px-2 py-0.5 rounded text-orange-500">{simulatedCode}</span>
                  </p>
                )}
              </div>
            )}

            {recoveryStep === 1 ? (
              <form onSubmit={handleSendRecovery} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Email address</label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={recoveryEmail}
                      onChange={e => setRecoveryEmail(e.target.value)}
                      placeholder="e.g. customer@logitrack.com"
                      className="w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2.5 rounded-xl cursor-pointer transition-colors"
                >
                  {loading ? 'Dispatched...' : 'Dispatch Reset Verification'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Verification Code</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={recoveryCode}
                      onChange={e => setRecoveryCode(e.target.value)}
                      placeholder="e.g. LTP-9284"
                      className="w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none font-mono tracking-wider"
                    />
                    <Key className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">New Secure Password</label>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                    <KeyRound className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold py-2.5 rounded-xl cursor-pointer transition-colors"
                >
                  {loading ? 'Updating Credentials...' : 'Save Password Credentials'}
                </button>
              </form>
            )}

            <button
              onClick={() => {
                setShowRecovery(false);
                setError('');
                setRecoveryStep(1);
                setRecoveryMessage('');
              }}
              className="w-full text-center text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer pt-2"
            >
              Back to Login Form
            </button>
          </div>
        ) : (
          /* ================= LOGIN & REGISTRATION VIEW ================= */
          <div className="space-y-5">
            
            {/* Role Selectors (Only shown in Login) */}
            {isLogin && (
              <div className="grid grid-cols-3 gap-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
                {(['customer', 'driver', 'admin'] as const).map(r => (
                  <button
                    key={r}
                    onClick={() => fillMockCredentials(r)}
                    className={`py-2 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                      role === r
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            )}

            {/* Quick Demo Helper box */}
            {isLogin && (
              <div className="bg-blue-50/70 dark:bg-blue-950/20 p-3 rounded-xl text-[10px] text-blue-800 dark:text-blue-300 border border-blue-100 dark:border-blue-900/30">
                <span className="font-bold">Sandbox Credentials Autofilled:</span> Log in to try role dashboards!
              </div>
            )}

            {isLogin ? (
              /* ================= LOGIN FORM ================= */
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Email address</label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="email@company.com"
                      className="w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-500">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowRecovery(true);
                        setError('');
                        setRecoveryEmail(email);
                      }}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                    <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl cursor-pointer transition-colors text-xs"
                >
                  {loading ? 'Authenticating...' : 'Sign In Carrier Port'}
                </button>

                <div className="text-center pt-2">
                  <span className="text-xs text-slate-400">New Client Partner? </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(false);
                      setError('');
                      setEmail('');
                      setPassword('');
                    }}
                    className="text-xs text-orange-500 hover:underline font-semibold cursor-pointer"
                  >
                    Register Here
                  </button>
                </div>
              </form>
            ) : (
              /* ================= SIGNUP FORM (Customer registration) ================= */
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Your Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={e => setName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full pl-9 pr-3 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
                      />
                      <User className="absolute left-3 top-3.5 h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Phone Number</label>
                    <div className="relative">
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        placeholder="+1 (555) 012"
                        className="w-full pl-9 pr-3 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
                      />
                      <Phone className="absolute left-3 top-3.5 h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Corporate / Company Name</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={companyName}
                      onChange={e => setCompanyName(e.target.value)}
                      placeholder="Global Trading Corp (Optional)"
                      className="w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                    <Briefcase className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Physical Dispatch Address</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      placeholder="742 Evergreen Terrace, Springfield"
                      className="w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                    <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Email address</label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="e.g. corporate@trade.com"
                      className="w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Secure Password</label>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                    <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2.5 rounded-xl cursor-pointer transition-colors text-xs"
                >
                  {loading ? 'Creating Account...' : 'Complete Client Sign Up'}
                </button>

                <div className="text-center pt-2">
                  <span className="text-xs text-slate-400">Already a Client Partner? </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(true);
                      setError('');
                    }}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold cursor-pointer"
                  >
                    Sign In
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
