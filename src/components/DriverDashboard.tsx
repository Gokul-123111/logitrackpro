import React, { useState, useRef, useEffect } from 'react';
import { Truck, MapPin, CheckCircle, Navigation, Award, Edit3, Clipboard, FileSignature, Upload, RefreshCw, Send, Check } from 'lucide-react';
import { Shipment } from '../types';

interface DriverDashboardProps {
  token: string;
  user: any;
  shipments: Shipment[];
  onRefreshData: () => void;
}

export default function DriverDashboard({
  token,
  user,
  shipments,
  onRefreshData,
}: DriverDashboardProps) {
  const [activeTab, setActiveTab] = useState<'tasks' | 'history' | 'profile'>('tasks');
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);

  // Status Updater fields
  const [newStatus, setNewStatus] = useState<Shipment['status']>('Picked Up');
  const [statusLocation, setStatusLocation] = useState('');
  const [statusDesc, setStatusDesc] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Signature Pad variables
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureCaptured, setSignatureCaptured] = useState(false);
  const [signatureSuccess, setSignatureSuccess] = useState(false);

  // Filter shipments assigned to this driver
  const activeDeliveries = shipments.filter(s => s.driverId === user.id && s.status !== 'Delivered' && s.status !== 'Cancelled');
  const completedDeliveries = shipments.filter(s => s.driverId === user.id && s.status === 'Delivered');

  // Load first delivery as default focus if exists
  useEffect(() => {
    if (activeDeliveries.length > 0 && !selectedShipment) {
      setSelectedShipment(activeDeliveries[0]);
    }
  }, [shipments]);

  // Set default status update based on current selection status
  useEffect(() => {
    if (selectedShipment) {
      const nextStatusMap: Record<string, Shipment['status']> = {
        'Confirmed': 'Picked Up',
        'Picked Up': 'In Warehouse',
        'In Warehouse': 'Dispatched',
        'Dispatched': 'In Transit',
        'In Transit': 'Out For Delivery',
        'Out For Delivery': 'Delivered',
      };
      setNewStatus(nextStatusMap[selectedShipment.status] || 'Delivered');
      setStatusLocation(selectedShipment.currentLocation || '');
    }
  }, [selectedShipment]);

  // HTML5 Canvas Drawing functions
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = '#1e3a8a'; // Deep blue ink
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';

    const rect = canvas.getBoundingClientRect();
    let x, y;
    if ('touches' in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }

    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    let x, y;
    if ('touches' in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }

    ctx.lineTo(x, y);
    ctx.stroke();
    setSignatureCaptured(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureCaptured(false);
    setSignatureSuccess(false);
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShipment || !statusLocation || !statusDesc) return;
    setIsUpdatingStatus(true);

    try {
      const response = await fetch(`/api/shipments/${selectedShipment.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: newStatus,
          location: statusLocation,
          description: statusDesc,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update status');
      }

      setSelectedShipment(data);
      setStatusDesc('');
      onRefreshData();
      alert(`Cargo milestone updated successfully: ${newStatus}`);
    } catch (err: any) {
      alert(err.message || 'Status update error');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handlePODSubmit = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedShipment) return;

    const signatureBase64 = canvas.toDataURL('image/png');

    try {
      const response = await fetch(`/api/shipments/${selectedShipment.id}/pod`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          signature: signatureBase64,
          proofImage: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=600', // Standard proof image
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit POD');
      }

      setSignatureSuccess(true);
      setSelectedShipment(null);
      onRefreshData();
      alert('Proof of Delivery successfully finalized and submitted. Cargo status marked as DELIVERED!');
    } catch (err: any) {
      alert(err.message || 'Failed to finalize delivery');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-[calc(100vh-4rem)]">
      <div className="grid md:grid-cols-12 gap-8">
        
        {/* Navigation Sidebar */}
        <div className="md:col-span-3 space-y-2">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-600 font-bold flex items-center justify-center font-display uppercase">
                {user.name.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-white leading-tight">{user.name}</p>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">Assigned Carrier Operator</p>
              </div>
            </div>

            <div className="h-[1px] bg-slate-100 dark:bg-slate-800"></div>

            <div className="flex flex-col gap-1">
              {[
                { id: 'tasks', label: 'Active Delivery Tasks', icon: Clipboard },
                { id: 'history', label: 'Deliveries History', icon: CheckCircle },
                { id: 'profile', label: 'Operator Profile', icon: Award },
              ].map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setSelectedShipment(null);
                    }}
                    className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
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
          
          {/* ================= ACTIVE TASKS LIST & CONTROLS ================= */}
          {activeTab === 'tasks' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Task Room</h2>
                  <p className="text-xs text-slate-500">Scan delivery checkpoints, report transitions, and finalize POD certificates</p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-950/20 px-3.5 py-1.5 rounded-lg border border-emerald-100 dark:border-emerald-900/30 text-[11px] font-semibold text-emerald-600">
                  Rating: 4.9 ★
                </div>
              </div>

              <div className="grid md:grid-cols-12 gap-6">
                
                {/* Active shipments sidebar */}
                <div className="md:col-span-5 space-y-3 max-h-[480px] overflow-y-auto pr-1">
                  {activeDeliveries.length === 0 ? (
                    <div className="p-10 text-center bg-white dark:bg-slate-900 rounded-2xl text-xs text-slate-400 border border-slate-100 dark:border-slate-800 font-medium">
                      Excellent job! No active delivery queues assigned.
                    </div>
                  ) : (
                    activeDeliveries.map(s => (
                      <div
                        key={s.id}
                        onClick={() => setSelectedShipment(s)}
                        className={`p-4 bg-white dark:bg-slate-900 rounded-xl border cursor-pointer transition ${
                          selectedShipment?.id === s.id
                            ? 'border-orange-500 bg-orange-50/10'
                            : 'border-slate-100 dark:border-slate-800 hover:border-slate-200'
                        }`}
                      >
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="font-mono text-slate-850 dark:text-white">{s.trackingNumber}</span>
                          <span className="px-2 py-0.5 bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400 rounded-full text-[9px] uppercase font-bold tracking-wider">
                            {s.status}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-2">{s.packageType} ({s.packageWeight} Kg)</p>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-3">
                          <MapPin className="h-3 w-3 text-orange-500" /> To: {s.destinationAddress}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                {/* Operations board */}
                <div className="md:col-span-7">
                  {selectedShipment ? (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
                      
                      {/* Segment header */}
                      <div className="flex justify-between items-start border-b border-slate-150 dark:border-slate-800 pb-4">
                        <div>
                          <span className="text-[10px] uppercase font-mono text-slate-400">Freight Segment Order</span>
                          <h4 className="font-mono font-bold text-slate-850 dark:text-white text-base">{selectedShipment.trackingNumber}</h4>
                        </div>
                        <span className="px-3 py-1 bg-blue-600 text-white rounded-full text-[10px] font-bold uppercase tracking-widest">{selectedShipment.status}</span>
                      </div>

                      {/* Cargo details */}
                      <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800/40 text-xs">
                        <div>
                          <span className="text-slate-400">Pickup Location</span>
                          <p className="font-semibold text-slate-850 dark:text-white mt-1">{selectedShipment.pickupAddress}</p>
                        </div>
                        <div>
                          <span className="text-slate-400">Destination Location</span>
                          <p className="font-semibold text-slate-850 dark:text-white mt-1">{selectedShipment.destinationAddress}</p>
                        </div>
                        <div className="col-span-2 pt-2 border-t border-slate-150 dark:border-slate-800">
                          <span className="text-slate-400">Consignment Notes / Special Instructions</span>
                          <p className="font-medium text-slate-600 dark:text-slate-400 mt-1">
                            {selectedShipment.specialInstructions || 'No custom handling instructions specified.'}
                          </p>
                        </div>
                      </div>

                      {/* Dynamic Operations Tabs: Progress update vs Digital signature on finish */}
                      {selectedShipment.status !== 'Out For Delivery' && selectedShipment.status !== 'Delivered' ? (
                        /* Standard location checkpoint update form */
                        <form onSubmit={handleUpdateStatus} className="space-y-4">
                          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                            <Navigation className="h-4.5 w-4.5 text-blue-500 animate-pulse" /> Publish Checkpoint Scan
                          </h5>
                          
                          <div className="grid sm:grid-cols-2 gap-4">
                            <div>
                              <label className="text-[10px] font-semibold text-slate-500 block mb-1">Advance Status To</label>
                              <select
                                value={newStatus}
                                onChange={e => setNewStatus(e.target.value as any)}
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                              >
                                <option value="Picked Up">Picked Up</option>
                                <option value="In Warehouse">In Warehouse</option>
                                <option value="Dispatched">Dispatched</option>
                                <option value="In Transit">In Transit</option>
                                <option value="Out For Delivery">Out For Delivery</option>
                              </select>
                            </div>

                            <div>
                              <label className="text-[10px] font-semibold text-slate-500 block mb-1">Current Scanned Location</label>
                              <input
                                type="text"
                                required
                                value={statusLocation}
                                onChange={e => setStatusLocation(e.target.value)}
                                placeholder="e.g. Dallas Regional Hub"
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-semibold text-slate-500 block mb-1">Milestone/Scan Activity Log Description</label>
                            <input
                              type="text"
                              required
                              value={statusDesc}
                              onChange={e => setStatusDesc(e.target.value)}
                              placeholder="e.g. Cargo scanned compliance check complete. Moving to transit corridor."
                              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white"
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={isUpdatingStatus}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-xl text-xs transition shadow-sm cursor-pointer"
                          >
                            {isUpdatingStatus ? 'Dispatching Milestone Log...' : 'Dispatch Milestone Scan'}
                          </button>
                        </form>
                      ) : (
                        /* Sign for delivery digital pad */
                        <div className="space-y-4">
                          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                            <FileSignature className="h-4.5 w-4.5 text-orange-500" /> Digital Proof of Delivery (POD)
                          </h5>
                          <p className="text-[10px] text-slate-500">Capture final customer signature using touch screen or mouse pointer to complete delivery transaction:</p>

                          {/* HTML5 Canvas Drawing Board */}
                          <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-55 dark:bg-slate-950">
                            <canvas
                              ref={canvasRef}
                              width={320}
                              height={150}
                              onMouseDown={startDrawing}
                              onMouseMove={draw}
                              onMouseUp={stopDrawing}
                              onMouseLeave={stopDrawing}
                              onTouchStart={startDrawing}
                              onTouchMove={draw}
                              onTouchEnd={stopDrawing}
                              className="w-full h-[150px] cursor-crosshair block bg-slate-50 dark:bg-slate-950"
                            />
                          </div>

                          <div className="flex justify-between items-center gap-4">
                            <button
                              type="button"
                              onClick={clearCanvas}
                              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold rounded-lg text-[10px] transition cursor-pointer"
                            >
                              Clear Drawing Ink
                            </button>
                            <button
                              type="button"
                              disabled={!signatureCaptured}
                              onClick={handlePODSubmit}
                              className={`px-5 py-2 text-white font-bold rounded-lg text-[10px] shadow transition cursor-pointer ${
                                signatureCaptured
                                  ? 'bg-emerald-600 hover:bg-emerald-700'
                                  : 'bg-slate-300 cursor-not-allowed'
                              }`}
                            >
                              Submit POD Certificate
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-slate-55 dark:bg-slate-900/50 border border-slate-150 dark:border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400 font-medium">
                      Select any active delivery order on the left to report location tracking or finalize delivery proof.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= COMPLETED DELIVERIES HISTORY ================= */}
          {activeTab === 'history' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm animate-fade-in space-y-6">
              <div>
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Operator Logbook</h2>
                <p className="text-xs text-slate-500">Overview of completed and signed cargo handovers</p>
              </div>

              {completedDeliveries.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-10">No completed delivery transits logged in database.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-150 dark:border-slate-800 text-slate-450 font-mono text-[10px]">
                        <th className="pb-3">TRACKING #</th>
                        <th className="pb-3">CARGO TYPE</th>
                        <th className="pb-3">Gross WEIGHT</th>
                        <th className="pb-3">DELIVERED TO</th>
                        <th className="pb-3">SIGNED</th>
                      </tr>
                    </thead>
                    <tbody>
                      {completedDeliveries.map(s => (
                        <tr key={s.id} className="border-b border-slate-50 dark:border-slate-800/40 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all">
                          <td className="py-4 font-mono font-bold text-slate-850 dark:text-white">{s.trackingNumber}</td>
                          <td className="py-4 font-semibold text-slate-600 dark:text-slate-300">{s.packageType}</td>
                          <td className="py-4 font-mono text-slate-500">{s.packageWeight} Kg</td>
                          <td className="py-4 text-slate-500 truncate max-w-[180px]">{s.destinationAddress}</td>
                          <td className="py-4">
                            {s.signature ? (
                              <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded inline-block">
                                <img src={s.signature} alt="Sign" className="h-6 w-auto dark:invert" />
                              </div>
                            ) : (
                              <span className="text-emerald-500 font-bold">Signed ✔</span>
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

          {/* ================= OPERATOR PROFILE DETAILS ================= */}
          {activeTab === 'profile' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm animate-fade-in space-y-6">
              <div>
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Operator Registry</h2>
                <p className="text-xs text-slate-500">Corporate verification and vehicle licensing credentials</p>
              </div>

              <div className="grid sm:grid-cols-2 gap-6 text-xs leading-relaxed">
                <div className="p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800/40 space-y-3">
                  <h4 className="font-display font-bold text-slate-850 dark:text-white flex items-center gap-1"><Award className="h-4.5 w-4.5 text-blue-500" /> Carrier Operator Details</h4>
                  <div className="space-y-1.5 text-slate-600 dark:text-slate-400">
                    <p>Name: <strong className="text-slate-850 dark:text-white">{user.name}</strong></p>
                    <p>Terminal Registration: <strong className="text-slate-850 dark:text-white">{user.email}</strong></p>
                    <p>Phone Link: <strong className="text-slate-850 dark:text-white">{user.phone}</strong></p>
                    <p>Database Role: <strong className="font-mono text-orange-500 uppercase">{user.role}</strong></p>
                  </div>
                </div>

                <div className="p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800/40 space-y-3">
                  <h4 className="font-display font-bold text-slate-850 dark:text-white flex items-center gap-1"><Truck className="h-4.5 w-4.5 text-orange-500" /> Assigned Vehicle Assets</h4>
                  <div className="space-y-1.5 text-slate-600 dark:text-slate-400">
                    <p>Lanes Classification: <strong className="text-slate-850 dark:text-white">Heavy Highway Container</strong></p>
                    <p>Plate License: <strong className="font-mono text-slate-850 dark:text-white">TX-892A-LTP</strong></p>
                    <p>Max Load Rating: <strong className="text-slate-850 dark:text-white">15,000 Kg (15 Tons)</strong></p>
                    <p>Assigned Depot: <strong className="text-slate-850 dark:text-white">LogiTrack Warehouse A, Houston</strong></p>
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
