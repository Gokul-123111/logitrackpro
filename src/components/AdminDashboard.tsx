import React, { useState, useEffect } from 'react';
import { Shield, Users, Truck, DollarSign, Clipboard, Package, MapPin, Download, Plus, Navigation, ShieldCheck, Check, Settings, Eye } from 'lucide-react';
import { Shipment, Vehicle, User, Invoice } from '../types';

interface AdminDashboardProps {
  token: string;
  user: any;
  shipments: Shipment[];
  vehicles: Vehicle[];
  onRefreshData: () => void;
}

export default function AdminDashboard({
  token,
  user,
  shipments,
  vehicles,
  onRefreshData,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'shipments' | 'vehicles' | 'users' | 'settings'>('overview');
  
  // Analytics State from API
  const [analytics, setAnalytics] = useState<any>(null);
  const [adminUsers, setAdminUsers] = useState<User[]>([]);

  // Assign Driver State
  const [assigningShipment, setAssigningShipment] = useState<Shipment | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState('');

  // Add Vehicle Form State
  const [newVehNumber, setNewVehNumber] = useState('');
  const [newVehType, setNewVehType] = useState<'Truck' | 'Mini Truck' | 'Van' | 'Bike' | 'Container'>('Van');
  const [newVehCapacity, setNewVehCapacity] = useState('1500');
  const [newVehSuccess, setNewVehSuccess] = useState(false);

  useEffect(() => {
    fetchAnalytics();
    fetchUsers();
  }, [shipments, vehicles]);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/api/analytics', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setAnalytics(data);
      }
    } catch (err) {
      console.error('Failed to load analytics', err);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setAdminUsers(data);
      }
    } catch (err) {
      console.error('Failed to load users', err);
    }
  };

  const handleAssignDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningShipment || !selectedDriverId) return;

    try {
      const res = await fetch(`/api/admin/shipments/${assigningShipment.id}/assign`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ driverId: selectedDriverId }),
      });

      if (res.ok) {
        alert(`Driver assigned successfully to Cargo: ${assigningShipment.trackingNumber}`);
        setAssigningShipment(null);
        setSelectedDriverId('');
        onRefreshData();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to assign driver');
      }
    } catch (err) {
      alert('Network error');
    }
  };

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVehNumber || !newVehCapacity) return;

    try {
      const res = await fetch('/api/vehicles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          vehicleNumber: newVehNumber,
          vehicleType: newVehType,
          capacity: Number(newVehCapacity),
        }),
      });

      if (res.ok) {
        setNewVehSuccess(true);
        setNewVehNumber('');
        onRefreshData();
        setTimeout(() => {
          setNewVehSuccess(false);
        }, 3000);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to register vehicle');
      }
    } catch (err) {
      alert('Network error');
    }
  };

  // CSV Exporter
  const handleExportShipmentsCSV = () => {
    if (shipments.length === 0) return;
    
    // Define headers
    const headers = ['Tracking Number', 'Customer ID', 'Pickup Address', 'Destination Address', 'Cargo Type', 'Weight (Kg)', 'Status', 'Cost ($)', 'Created At'];
    
    // Map records
    const rows = shipments.map(s => [
      s.trackingNumber,
      s.customerId,
      `"${s.pickupAddress.replace(/"/g, '""')}"`,
      `"${s.destinationAddress.replace(/"/g, '""')}"`,
      s.packageType,
      s.packageWeight,
      s.status,
      s.shippingCost,
      s.createdAt,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `LogiTrack_Shipments_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getAvailableDrivers = () => {
    return adminUsers.filter(u => u.role === 'driver');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-[calc(100vh-4rem)]">
      <div className="grid md:grid-cols-12 gap-8">
        
        {/* Navigation Sidebar */}
        <div className="md:col-span-3 space-y-2">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 font-bold flex items-center justify-center font-display uppercase">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-white leading-tight">sarah Jenkins</p>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">Control Tower Admin</p>
              </div>
            </div>

            <div className="h-[1px] bg-slate-100 dark:bg-slate-800"></div>

            <div className="flex flex-col gap-1">
              {[
                { id: 'overview', label: 'Analytics Dashboard', icon: Clipboard },
                { id: 'shipments', label: 'Manage Shipments', icon: Package },
                { id: 'vehicles', label: 'Fleet & Vehicle Manager', icon: Truck },
                { id: 'users', label: 'Partner & Operator Index', icon: Users },
                { id: 'settings', label: 'App Settings', icon: Settings },
              ].map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setAssigningShipment(null);
                    }}
                    className={`flex items-center gap-2.5 px-4.5 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-blue-600 text-white shadow'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dynamic Panels */}
        <div className="md:col-span-9 space-y-6">
          
          {/* ================= ADMIN ANALYTICS DASHBOARD ================= */}
          {activeTab === 'overview' && analytics && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Corporate control Tower</h2>
                  <p className="text-xs text-slate-500">Live multi-modal fleet monitoring, revenue calculations, and routing analytics</p>
                </div>
                <button
                  onClick={handleExportShipmentsCSV}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition shadow cursor-pointer"
                >
                  <Download className="h-4 w-4" /> Export Cargo Roster (.CSV)
                </button>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Total Tariffs</span>
                    <p className="text-2xl font-display font-bold mt-1 text-emerald-600 dark:text-emerald-400">${analytics.totalRevenue.toFixed(2)}</p>
                  </div>
                  <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/25 rounded-xl text-emerald-600">
                    <DollarSign className="h-5 w-5" />
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Freight Consignments</span>
                    <p className="text-2xl font-display font-bold mt-1 text-slate-800 dark:text-white">{analytics.totalShipments}</p>
                  </div>
                  <div className="p-2.5 bg-blue-50 dark:bg-blue-950/25 rounded-xl text-blue-600">
                    <Package className="h-5 w-5" />
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Active Lanes</span>
                    <p className="text-2xl font-display font-bold mt-1 text-orange-500">{analytics.activeShipments}</p>
                  </div>
                  <div className="p-2.5 bg-orange-50 dark:bg-orange-950/25 rounded-xl text-orange-500">
                    <Navigation className="h-5 w-5" />
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Available Fleet</span>
                    <p className="text-2xl font-display font-bold mt-1 text-blue-600 dark:text-blue-400">{analytics.vehicleStats.availableVehicles}</p>
                  </div>
                  <div className="p-2.5 bg-blue-50 dark:bg-blue-950/25 rounded-xl text-blue-600">
                    <Truck className="h-5 w-5" />
                  </div>
                </div>
              </div>

              {/* Two Column Layout: Interactive Chart & Status Breakdown */}
              <div className="grid md:grid-cols-12 gap-6">
                
                {/* Custom Interactive SVG Line Chart */}
                <div className="md:col-span-8 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">Weekly Logistics Earnings Trend</h3>
                    <p className="text-[10px] text-slate-400">Total tariff revenue logged from completed freight transactions</p>
                  </div>

                  <div className="h-52 w-full bg-slate-50 dark:bg-slate-950 rounded-xl p-4 border border-slate-100 dark:border-slate-850 relative flex items-end">
                    
                    {/* Background Grid Lines */}
                    <div className="absolute inset-x-4 inset-y-10 flex flex-col justify-between pointer-events-none">
                      <div className="border-b border-dashed border-slate-100 dark:border-slate-850 w-full h-[1px]"></div>
                      <div className="border-b border-dashed border-slate-100 dark:border-slate-850 w-full h-[1px]"></div>
                      <div className="border-b border-dashed border-slate-100 dark:border-slate-850 w-full h-[1px]"></div>
                    </div>

                    <svg className="absolute inset-x-4 inset-y-10 h-[calc(100%-5rem)] w-[calc(100%-2rem)] overflow-visible" viewBox="0 0 400 100" preserveAspectRatio="none">
                      <polyline
                        fill="none"
                        stroke="#2563eb"
                        strokeWidth="3.5"
                        points="10,85 70,75 130,60 190,65 250,45 310,70 370,15"
                      />
                      {/* Dots on coordinate nodes */}
                      <circle cx="10" cy="85" r="5.5" fill="#f97316" />
                      <circle cx="70" cy="75" r="5.5" fill="#2563eb" />
                      <circle cx="130" cy="60" r="5.5" fill="#2563eb" />
                      <circle cx="190" cy="65" r="5.5" fill="#2563eb" />
                      <circle cx="250" cy="45" r="5.5" fill="#2563eb" />
                      <circle cx="310" cy="70" r="5.5" fill="#2563eb" />
                      <circle cx="370" cy="15" r="6" fill="#10b981" className="status-pulse" />
                    </svg>

                    <div className="w-full flex justify-between px-2 text-[9px] font-mono font-bold text-slate-400 relative z-10 pt-4">
                      <span>Mon ($450)</span>
                      <span>Tue ($850)</span>
                      <span>Wed ($1.1k)</span>
                      <span>Thu ($950)</span>
                      <span>Fri ($1.5k)</span>
                      <span>Sat ($850)</span>
                      <span className="text-emerald-500">Today (${analytics.totalRevenue.toFixed(0)})</span>
                    </div>
                  </div>
                </div>

                {/* Status distribution list */}
                <div className="md:col-span-4 bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">Milestone Lanes Load</h3>
                  
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {Object.entries(analytics.statusCounts).map(([stat, count]: any) => (
                      <div key={stat} className="flex justify-between items-center text-xs p-2.5 rounded-lg border border-slate-50 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                        <span className="font-medium text-slate-600 dark:text-slate-350">{stat}</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-950 px-2 py-0.5 rounded text-[10px]">
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= SHIPMENT CARGO MANAGER ================= */}
          {activeTab === 'shipments' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-100 dark:border-slate-800 shadow-sm animate-fade-in space-y-6">
              
              <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Freight Cargo Ledger</h2>
                  <p className="text-xs text-slate-500">Monitor active consignments and manage operator driver assignments</p>
                </div>
              </div>

              {/* Assign Driver Form Overlay if triggered */}
              {assigningShipment && (
                <div className="p-5 bg-blue-50 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-900/50 rounded-2xl space-y-4 animate-fade-in">
                  <h4 className="font-display font-bold text-sm text-blue-900 dark:text-blue-300">Assign Courier Operator Driver</h4>
                  <p className="text-xs text-slate-500">Assign an available operator to manage Cargo booking: <span className="font-mono font-bold text-blue-600">{assigningShipment.trackingNumber}</span></p>
                  
                  <form onSubmit={handleAssignDriver} className="flex flex-wrap gap-4 items-center">
                    <div className="flex-1 min-w-[200px]">
                      <select
                        required
                        value={selectedDriverId}
                        onChange={e => setSelectedDriverId(e.target.value)}
                        className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white"
                      >
                        <option value="">Select Carrier Operator...</option>
                        {getAvailableDrivers().map(d => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.email})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition cursor-pointer"
                      >
                        Approve Operator
                      </button>
                      <button
                        type="button"
                        onClick={() => setAssigningShipment(null)}
                        className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-300 text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Shipments Ledger Table */}
              {shipments.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-10">No shipments registered inside database yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-mono text-[10px]">
                        <th className="pb-3">TRACKING #</th>
                        <th className="pb-3">CARGO TYPE</th>
                        <th className="pb-3">ORIGIN</th>
                        <th className="pb-3">DESTINATION</th>
                        <th className="pb-3">EST. ARRIVAL</th>
                        <th className="pb-3">DRIVER</th>
                        <th className="pb-3">STATUS</th>
                        <th className="pb-3 text-right">ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shipments.map(s => (
                        <tr key={s.id} className="border-b border-slate-50 dark:border-slate-800/40 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all">
                          <td className="py-4 font-mono font-bold text-slate-850 dark:text-white">{s.trackingNumber}</td>
                          <td className="py-4 font-semibold text-slate-600 dark:text-slate-350">{s.packageType}</td>
                          <td className="py-4 text-slate-500 truncate max-w-[120px]">{s.pickupAddress}</td>
                          <td className="py-4 text-slate-500 truncate max-w-[120px]">{s.destinationAddress}</td>
                          <td className="py-4 text-slate-500">{new Date(s.estimatedDelivery).toLocaleDateString()}</td>
                          <td className="py-4">
                            {s.driverId ? (
                              <span className="font-medium text-slate-700 dark:text-slate-300">
                                {adminUsers.find(u => u.id === s.driverId)?.name || 'Assigned'}
                              </span>
                            ) : (
                              <span className="text-orange-500 font-bold">Unassigned ⚠</span>
                            )}
                          </td>
                          <td className="py-4">
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30">
                              {s.status}
                            </span>
                          </td>
                          <td className="py-4 text-right">
                            {!s.driverId && s.status !== 'Cancelled' ? (
                              <button
                                onClick={() => setAssigningShipment(s)}
                                className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-[10px] px-2.5 py-1 rounded-lg shadow-sm cursor-pointer"
                              >
                                Assign
                              </button>
                            ) : (
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">Verified ✔</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ================= FLEET & VEHICLE MANAGEMENT ================= */}
          {activeTab === 'vehicles' && (
            <div className="grid md:grid-cols-12 gap-6 animate-fade-in">
              
              {/* Left Column: Register Fleet Vehicle Form */}
              <div className="md:col-span-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4 h-fit">
                <div>
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">Register Fleet Vehicle</h3>
                  <p className="text-[11px] text-slate-500">Log new heavy carriers or hyperlocal bikes into the fleet registry</p>
                </div>

                {newVehSuccess && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 rounded-xl text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                    Vehicle successfully cataloged into database!
                  </div>
                )}

                <form onSubmit={handleCreateVehicle} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1">License Plate Number</label>
                    <input
                      type="text"
                      required
                      value={newVehNumber}
                      onChange={e => setNewVehNumber(e.target.value)}
                      placeholder="e.g. TX-892A-LTP"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1">Vehicle Classification</label>
                    <select
                      value={newVehType}
                      onChange={e => setNewVehType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white"
                    >
                      <option value="Container">Container Transporter</option>
                      <option value="Truck">Heavy Load Truck</option>
                      <option value="Mini Truck">Mini Truck Carrier</option>
                      <option value="Van">Delivery Van Asset</option>
                      <option value="Bike">Courier Rider Bike</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold text-slate-500 block mb-1">Max Weight Capacity (Kg)</label>
                    <input
                      type="number"
                      required
                      value={newVehCapacity}
                      onChange={e => setNewVehCapacity(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs py-2.5 rounded-xl transition cursor-pointer"
                  >
                    Commit Fleet Asset
                  </button>
                </form>
              </div>

              {/* Right Column: Fleet assets Grid list */}
              <div className="md:col-span-8 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">Active Fleet Registry</h3>
                
                <div className="grid sm:grid-cols-2 gap-4">
                  {vehicles.map(v => (
                    <div key={v.id} className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-mono font-bold text-slate-850 dark:text-white">{v.vehicleNumber}</span>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${v.availability ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600' : 'bg-red-100 dark:bg-red-950 text-red-600'}`}>
                          {v.availability ? 'Available' : 'Occupied'}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{v.vehicleType}</p>
                      <div className="h-[1px] bg-slate-150 dark:bg-slate-800 my-2"></div>
                      <p className="text-[10px] text-slate-500">Gross Capacity: <strong className="text-slate-700 dark:text-slate-200">{v.capacity} Kg</strong></p>
                      <p className="text-[10px] text-slate-500">
                        Assigned Driver: <strong className="text-slate-700 dark:text-slate-200">
                          {v.assignedDriverId ? (adminUsers.find(u => u.id === v.assignedDriverId)?.name || 'Assigned') : 'None'}
                        </strong>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= REGISTERED PARTNER & OPERATOR INDEX ================= */}
          {activeTab === 'users' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-100 dark:border-slate-800 shadow-sm animate-fade-in space-y-6">
              <div>
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Partner & Operator Index</h2>
                <p className="text-xs text-slate-500">Directory of registered corporate client accounts and heavy transport driver operators</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-mono text-[10px]">
                      <th className="pb-3">NAME</th>
                      <th className="pb-3">EMAIL ADDRESS</th>
                      <th className="pb-3">PHONE LINK</th>
                      <th className="pb-3 text-right">ROLE / DESIGNATION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminUsers.map(u => (
                      <tr key={u.id} className="border-b border-slate-50 dark:border-slate-800/40 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all">
                        <td className="py-4 font-bold text-slate-850 dark:text-white">{u.name}</td>
                        <td className="py-4 font-mono text-slate-500">{u.email}</td>
                        <td className="py-4 text-slate-500">{u.phone}</td>
                        <td className="py-4 text-right">
                          <span className={`px-2.5 py-1 rounded text-[9px] font-bold font-mono uppercase tracking-wider ${
                            u.role === 'admin'
                              ? 'bg-purple-100 dark:bg-purple-950 text-purple-600'
                              : u.role === 'driver'
                              ? 'bg-orange-100 dark:bg-orange-950 text-orange-600'
                              : 'bg-blue-100 dark:bg-blue-950 text-blue-600'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= APP SETTINGS ================= */}
          {activeTab === 'settings' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm animate-fade-in space-y-6">
              <div>
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Platform Settings</h2>
                <p className="text-xs text-slate-500">Configure logistics lanes compliance, notification triggers, and API gateway routes</p>
              </div>

              <div className="grid sm:grid-cols-2 gap-6 text-xs leading-relaxed">
                <div className="p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800/40 space-y-3">
                  <h4 className="font-display font-bold text-slate-850 dark:text-white flex items-center gap-1"><ShieldCheck className="h-4.5 w-4.5 text-blue-500" /> Lane Compliances</h4>
                  <div className="space-y-1.5 text-slate-600 dark:text-slate-400">
                    <p>Safety Audits: <strong className="text-emerald-500">Compliant ✔</strong></p>
                    <p>Highway Transponder Sync: <strong className="text-emerald-500">Active ✔</strong></p>
                    <p>Temperature Alert Bounds: <strong className="text-slate-850 dark:text-white">0°C to 4°C</strong></p>
                  </div>
                </div>

                <div className="p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800/40 space-y-3">
                  <h4 className="font-display font-bold text-slate-850 dark:text-white flex items-center gap-1"><Navigation className="h-4.5 w-4.5 text-orange-500" /> Gateway Routes</h4>
                  <div className="space-y-1.5 text-slate-600 dark:text-slate-400">
                    <p>GPS Scan Sync Rate: <strong className="text-slate-850 dark:text-white">Every 5 Seconds</strong></p>
                    <p>Automated Billing: <strong className="text-slate-850 dark:text-white">Line-Item Invoices</strong></p>
                    <p>Email Notifications Dispatcher: <strong className="text-emerald-500">Online ✔</strong></p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
