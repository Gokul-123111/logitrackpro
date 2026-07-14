import React, { useState, useEffect } from 'react';
import { Book, History, MapPin, CreditCard, HelpCircle, MessageSquare, Plus, Search, Filter, Download, ArrowRight, ShieldCheck, FileText, Send, User, CheckCircle2, Clock } from 'lucide-react';
import { Shipment, Invoice, Payment, SupportTicket, Notification } from '../types';

interface CustomerDashboardProps {
  token: string;
  user: any;
  shipments: Shipment[];
  invoices: Invoice[];
  payments: Payment[];
  tickets: SupportTicket[];
  onRefreshData: () => void;
}

export default function CustomerDashboard({
  token,
  user,
  shipments,
  invoices,
  payments,
  tickets,
  onRefreshData,
}: CustomerDashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'book' | 'history' | 'payments' | 'tickets' | 'chat'>('overview');
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);

  // Search/Filters
  const [searchHistory, setSearchHistory] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Booking Form States
  const [pickupAddress, setPickupAddress] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [packageType, setPackageType] = useState('Industrial Cargo');
  const [packageWeight, setPackageWeight] = useState('15');
  const [dimensions, setDimensions] = useState('40x40x40 cm');
  const [deliveryType, setDeliveryType] = useState<'standard' | 'express' | 'same-day'>('standard');
  const [insuranceOption, setInsuranceOption] = useState(false);
  const [pickupDate, setPickupDate] = useState(new Date().toISOString().split('T')[0]);
  const [deliveryDate, setDeliveryDate] = useState(new Date(Date.now() + 3*24*60*60*1000).toISOString().split('T')[0]);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'UPI' | 'Credit Card' | 'Debit Card' | 'Net Banking'>('UPI');
  const [bookingCost, setBookingCost] = useState(0);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // Ticket Form States
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketSuccess, setTicketSuccess] = useState(false);
  const [ticketError, setTicketError] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [replyMessage, setReplyMessage] = useState('');

  // Live Chat Bot States
  const [chatMessages, setChatMessages] = useState<{ sender: 'user' | 'bot'; text: string; time: string }[]>([
    { sender: 'bot', text: `Hello! I am LogiBot, your automated customer service agent. You can ask me to "track <number>" (e.g. track LTP102948) or query standard rates. How can I help you today?`, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
  ]);
  const [chatInput, setChatInput] = useState('');

  // Dynamic cost updates on book form changes
  useEffect(() => {
    let cost = 50 + Number(packageWeight || 0) * 2;
    if (deliveryType === 'express') cost *= 1.5;
    if (deliveryType === 'same-day') cost *= 2.5;
    if (insuranceOption) cost += 35;
    setBookingCost(Math.round(cost * 100) / 100);
  }, [packageWeight, deliveryType, insuranceOption]);

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess(false);

    try {
      const response = await fetch('/api/shipments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          pickupAddress,
          destinationAddress,
          packageType,
          packageWeight: Number(packageWeight),
          dimensions,
          deliveryType,
          insuranceOption,
          pickupDate,
          deliveryDate,
          specialInstructions,
          paymentMethod,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Booking request failed');
      }

      setBookingSuccess(true);
      onRefreshData();

      // Clear Form
      setPickupAddress('');
      setDestinationAddress('');
      setSpecialInstructions('');
      setSelectedShipment(data); // Open tracking for it!
      setTimeout(() => {
        setBookingSuccess(false);
        setActiveTab('history');
      }, 2500);

    } catch (err: any) {
      setBookingError(err.message || 'Server error, please check fields.');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject || !ticketMessage) return;
    setTicketError('');
    setTicketSuccess(false);

    try {
      const response = await fetch('/api/support-tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ subject: ticketSubject, message: ticketMessage }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit ticket');
      }

      setTicketSuccess(true);
      setTicketSubject('');
      setTicketMessage('');
      onRefreshData();
      setTimeout(() => {
        setTicketSuccess(false);
      }, 3000);
    } catch (err: any) {
      setTicketError(err.message || 'Failed to send ticket');
    }
  };

  const handleTicketReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim() || !selectedTicket) return;

    try {
      const response = await fetch(`/api/support-tickets/${selectedTicket.id}/replies`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ message: replyMessage }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to send reply');
      }

      setSelectedTicket(data);
      setReplyMessage('');
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Failed to send reply');
    }
  };

  const handlePayInvoice = async (invoice: Invoice) => {
    const confirmPay = window.confirm(`Proceed to pay INV Invoice: ${invoice.invoiceNumber} for $${invoice.amount.toFixed(2)}?`);
    if (!confirmPay) return;

    try {
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          shipmentId: invoice.shipmentId,
          invoiceId: invoice.id,
          amount: invoice.amount,
          method: 'Credit Card', // Simulated gateway
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Payment gateway failed');
      }

      alert('Payment authorized successfully. Your invoice is updated to PAID.');
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Payment failed');
    }
  };

  const handleLiveChatSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput.trim();
    const newMsgs = [
      ...chatMessages,
      { sender: 'user' as const, text: userMsg, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
    ];
    setChatMessages(newMsgs);
    setChatInput('');

    // Process Bot reply
    setTimeout(() => {
      let botResponse = `I received your message. If you want to check a shipment, type: "track <trackingNumber>" (e.g. track LTP102948).`;
      
      const cleanMsg = userMsg.toLowerCase();
      if (cleanMsg.includes('track')) {
        const match = userMsg.match(/LTP\d+/i);
        if (match) {
          const tracking = match[0].toUpperCase();
          const found = shipments.find(s => s.trackingNumber.toUpperCase() === tracking);
          if (found) {
            botResponse = `Shipment ${tracking} is currently [${found.status}]. Last scanned at "${found.currentLocation}". Estimated arrival date: ${new Date(found.estimatedDelivery).toLocaleDateString()}.`;
          } else {
            botResponse = `I searched our system but could not locate tracking number ${tracking} in your history. Please check the spelling and try again.`;
          }
        } else {
          botResponse = `Please provide a tracking number with your request, like: "track LTP102948".`;
        }
      } else if (cleanMsg.includes('hello') || cleanMsg.includes('hi')) {
        botResponse = `Hello ${user.name}! I am the automated LogiBot assistant. Need help booking, checking invoices, or tracking a courier? Just let me know.`;
      } else if (cleanMsg.includes('price') || cleanMsg.includes('cost') || cleanMsg.includes('rate')) {
        botResponse = `Our base rate starts at $50.00, plus $2.00 per kilogram. Express transits feature a 1.5x multiplier. You can use our "Book Delivery" tab to auto-calculate exact costs instantly.`;
      } else if (cleanMsg.includes('insurance')) {
        botResponse = `Yes! We provide full-value cargo insurance coverage for an additional flat rate of $35.00 per shipment. This covers loss or transit damages completely.`;
      }

      setChatMessages(prev => [
        ...prev,
        { sender: 'bot' as const, text: botResponse, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
      ]);
    }, 800);
  };

  const handleDownloadInvoicePDF = (inv: Invoice) => {
    // Generate a beautiful printable layout
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice ${inv.invoiceNumber}</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #333; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #3b82f6; padding-bottom: 20px; }
            .meta { margin: 20px 0; font-size: 14px; line-height: 1.6; }
            .table { width: 100%; border-collapse: collapse; margin-top: 30px; }
            .table th, .table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
            .table th { background: #f3f4f6; }
            .total { text-align: right; margin-top: 30px; font-size: 18px; font-weight: bold; }
            .footer { margin-top: 50px; text-align: center; font-size: 11px; color: #777; border-top: 1px solid #eee; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h2 style="margin:0; color:#1d4ed8;">LogiTrack Pro Invoicing</h2>
              <p style="margin:5px 0 0 0; font-size:12px;">Global Multi-Modal Freight Network</p>
            </div>
            <div style="text-align:right;">
              <h3 style="margin:0;">INVOICE</h3>
              <p style="margin:5px 0 0 0; font-family:monospace; font-weight:bold;">${inv.invoiceNumber}</p>
            </div>
          </div>
          
          <div class="meta" style="display:flex; justify-content:space-between;">
            <div>
              <strong>Billed To:</strong><br>
              ${user.name}<br>
              ${user.phone}<br>
              Account ID: ${user.id}
            </div>
            <div style="text-align:right;">
              <strong>Dates:</strong><br>
              Issue Date: ${new Date(inv.issueDate).toLocaleDateString()}<br>
              Due Date: ${new Date(inv.dueDate).toLocaleDateString()}<br>
              <strong>Status: <span style="color:${inv.status === 'Paid' ? '#10b981' : '#f59e0b'}">${inv.status.toUpperCase()}</span></strong>
            </div>
          </div>

          <table class="table">
            <thead>
              <tr>
                <th>Description</th>
                <th>Cargo Itemization</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>LTP Freight Line Carriage</strong><br>Transit Corridor Segment Shipment Carriage ID: ${inv.shipmentId}</td>
                <td>Standard/Express Cargo Consignment</td>
                <td>1</td>
                <td>$${inv.amount.toFixed(2)}</td>
                <td>$${inv.amount.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          <div class="total">
            Total Billed Amount: $${inv.amount.toFixed(2)}
          </div>

          <div class="footer">
            Thank you for shipping with LogiTrack Pro. For safety, declarations, and custom claims, consult support@logitrack.com.<br>
            © 2026 LogiTrack Pro Logistics. All corporate liabilities reserved.
          </div>

          <script>
            window.onload = function() { window.print(); };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const filteredHistory = shipments.filter(s => {
    const matchesSearch = s.trackingNumber.toLowerCase().includes(searchHistory.toLowerCase()) ||
                          s.pickupAddress.toLowerCase().includes(searchHistory.toLowerCase()) ||
                          s.destinationAddress.toLowerCase().includes(searchHistory.toLowerCase());
    if (statusFilter === 'all') return matchesSearch;
    return matchesSearch && s.status.toLowerCase() === statusFilter.toLowerCase();
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-[calc(100vh-4rem)]">
      <div className="grid md:grid-cols-12 gap-8">
        
        {/* Sidebar Nav */}
        <div className="md:col-span-3 space-y-2">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 font-bold flex items-center justify-center font-display uppercase">
                {user.name.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-white leading-tight">{user.name}</p>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">{user.email}</p>
              </div>
            </div>

            <div className="h-[1px] bg-slate-100 dark:bg-slate-800"></div>

            <div className="flex flex-col gap-1">
              {[
                { id: 'overview', label: 'Dashboard Home', icon: FileText },
                { id: 'book', label: 'Book Delivery', icon: Book },
                { id: 'history', label: 'My Consignments', icon: History },
                { id: 'payments', label: 'Invoices & Pay', icon: CreditCard },
                { id: 'tickets', label: 'Support Tickets', icon: HelpCircle },
                { id: 'chat', label: 'Consult LogiBot', icon: MessageSquare },
              ].map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setSelectedTicket(null);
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

        {/* Dynamic Panel Content */}
        <div className="md:col-span-9 space-y-6">
          
          {/* ================= OVERVIEW / DASHBOARD HOME ================= */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Customer Console</h2>
                  <p className="text-xs text-slate-500">Monitor active freight, pay invoices, and secure support routes</p>
                </div>
                <button
                  onClick={() => setActiveTab('book')}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition shadow cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Book New Shipment
                </button>
              </div>

              {/* Counters */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Total Cargo</span>
                  <p className="text-2xl font-display font-bold mt-1 text-slate-850 dark:text-white">{shipments.length}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Active Transit</span>
                  <p className="text-2xl font-display font-bold mt-1 text-orange-500">
                    {shipments.filter(s => s.status !== 'Delivered' && s.status !== 'Cancelled').length}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Invoices Due</span>
                  <p className="text-2xl font-display font-bold mt-1 text-red-500">
                    {invoices.filter(i => i.status !== 'Paid').length}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Support Desk</span>
                  <p className="text-2xl font-display font-bold mt-1 text-blue-600 dark:text-blue-400">
                    {tickets.filter(t => t.status === 'Open').length} Open
                  </p>
                </div>
              </div>

              {/* Active Tracking Focus */}
              {shipments.filter(s => s.status !== 'Delivered' && s.status !== 'Cancelled').length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                  <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <Clock className="h-5 w-5 text-orange-500 animate-pulse" /> Active Lane Tracking
                  </h3>
                  
                  {/* Select the first active shipment for map focus */}
                  {(() => {
                    const activeS = shipments.find(s => s.status !== 'Delivered' && s.status !== 'Cancelled')!;
                    return (
                      <div className="grid md:grid-cols-12 gap-6 items-center">
                        <div className="md:col-span-4 space-y-3">
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Tracking Number</span>
                            <p className="font-mono font-bold text-slate-800 dark:text-white text-base">{activeS.trackingNumber}</p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Package Type</span>
                            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">{activeS.packageType} ({activeS.packageWeight} Kg)</p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Current Scanned Location</span>
                            <p className="text-xs text-orange-600 font-bold flex items-center gap-1 mt-0.5">
                              <MapPin className="h-3.5 w-3.5" /> {activeS.currentLocation}
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedShipment(activeS);
                              setActiveTab('history');
                            }}
                            className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center gap-1 cursor-pointer pt-2"
                          >
                            Explore Detailed Milestone Timeline <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>

                        {/* Interactive SVG Route Map */}
                        <div className="md:col-span-8 bg-slate-50 dark:bg-slate-950 rounded-xl p-4 border border-slate-100 dark:border-slate-800/50 flex flex-col justify-between h-48 relative overflow-hidden">
                          <span className="text-[9px] uppercase tracking-widest text-slate-400 font-bold font-mono">Simulated Freight Route Map Vector</span>
                          
                          {/* Simulated SVG Route Drawing */}
                          <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 400 150">
                            <defs>
                              <linearGradient id="routeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#2563eb" />
                                <stop offset="50%" stopColor="#f97316" />
                                <stop offset="100%" stopColor="#10b981" />
                              </linearGradient>
                            </defs>
                            <path d="M 50 100 Q 200 20 350 100" fill="none" stroke="url(#routeGrad)" strokeWidth="3" strokeDasharray="6,4" />
                            
                            {/* Origin Ring */}
                            <circle cx="50" cy="100" r="7" fill="#2563eb" />
                            <circle cx="50" cy="100" r="11" fill="none" stroke="#2563eb" strokeWidth="2" opacity="0.4" />
                            
                            {/* Destination Ring */}
                            <circle cx="350" cy="100" r="7" fill="#10b981" />
                            <circle cx="350" cy="100" r="11" fill="none" stroke="#10b981" strokeWidth="2" opacity="0.4" />

                            {/* Current Cargo Marker along path */}
                            <circle cx="210" cy="50" r="6" fill="#f97316" className="status-pulse" />
                            <circle cx="210" cy="50" r="12" fill="none" stroke="#f97316" strokeWidth="2" opacity="0.5" className="status-pulse" />
                          </svg>

                          <div className="flex justify-between relative z-10 text-[10px] font-bold">
                            <div className="text-left bg-white/80 dark:bg-slate-900/85 p-1 rounded">
                              <p className="text-blue-600">ORIGIN</p>
                              <p className="text-slate-500 text-[9px] truncate max-w-[100px]">{activeS.pickupAddress}</p>
                            </div>
                            <div className="text-center bg-white/80 dark:bg-slate-900/85 p-1 rounded">
                              <p className="text-orange-500">IN TRANSIT</p>
                              <p className="text-[8px] text-slate-500">Scanned Near Core Hub</p>
                            </div>
                            <div className="text-right bg-white/80 dark:bg-slate-900/85 p-1 rounded">
                              <p className="text-emerald-600">DESTINATION</p>
                              <p className="text-slate-500 text-[9px] truncate max-w-[100px]">{activeS.destinationAddress}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Recent Orders Overview Table */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm">
                <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white mb-4">Recent Bookings Summary</h3>
                {shipments.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No shipments recorded yet. Click "Book Delivery" to begin.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-mono text-[10px]">
                          <th className="pb-3 font-semibold">TRACKING #</th>
                          <th className="pb-3 font-semibold">CARGO TYPE</th>
                          <th className="pb-3 font-semibold">DESTINATION</th>
                          <th className="pb-3 font-semibold">EST. ARRIVAL</th>
                          <th className="pb-3 font-semibold">FEE</th>
                          <th className="pb-3 font-semibold text-right">STATUS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shipments.slice(0, 4).map(s => (
                          <tr key={s.id} className="border-b border-slate-50 dark:border-slate-800/40 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all">
                            <td className="py-3 font-mono font-bold text-slate-700 dark:text-slate-300">{s.trackingNumber}</td>
                            <td className="py-3 font-medium text-slate-600 dark:text-slate-300">{s.packageType}</td>
                            <td className="py-3 text-slate-500 truncate max-w-[150px]">{s.destinationAddress}</td>
                            <td className="py-3 text-slate-500">{new Date(s.estimatedDelivery).toLocaleDateString()}</td>
                            <td className="py-3 font-semibold text-slate-800 dark:text-slate-200">${s.shippingCost.toFixed(2)}</td>
                            <td className="py-3 text-right">
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 border border-blue-100 dark:border-blue-900/30">
                                {s.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= BOOK DELIVERY FORM ================= */}
          {activeTab === 'book' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 border border-slate-100 dark:border-slate-800 shadow-sm animate-fade-in space-y-6">
              <div>
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Book Carriage Consignment</h2>
                <p className="text-xs text-slate-500">Provide pickup coordinates and package itemization to calculate exact carriage tariffs</p>
              </div>

              {bookingSuccess && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/50 rounded-xl text-xs text-emerald-600 dark:text-emerald-400 font-semibold animate-fade-in">
                  Carriage order successfully registered into database! A printable invoice has been issued. Redirecting to tracking...
                </div>
              )}

              {bookingError && (
                <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-xl text-xs text-red-600 dark:text-red-400 font-semibold">
                  {bookingError}
                </div>
              )}

              <form onSubmit={handleBookSubmit} className="space-y-6">
                
                {/* addresses */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Pickup Address / Terminal Location</label>
                    <input
                      type="text"
                      required
                      value={pickupAddress}
                      onChange={e => setPickupAddress(e.target.value)}
                      placeholder="e.g. Warehouse A, Houston, TX"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Destination Delivery Address</label>
                    <input
                      type="text"
                      required
                      value={destinationAddress}
                      onChange={e => setDestinationAddress(e.target.value)}
                      placeholder="e.g. Retail Hub Inc, Dallas, TX"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Cargo Details */}
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Cargo / Package Description</label>
                    <input
                      type="text"
                      required
                      value={packageType}
                      onChange={e => setPackageType(e.target.value)}
                      placeholder="e.g. Industrial Sensors"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Gross Weight (Kg)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={packageWeight}
                      onChange={e => setPackageWeight(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Physical Dimensions (L x W x H)</label>
                    <input
                      type="text"
                      required
                      value={dimensions}
                      onChange={e => setDimensions(e.target.value)}
                      placeholder="e.g. 50x50x50 cm"
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Logistics Classes & Dates */}
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Speed Classification</label>
                    <select
                      value={deliveryType}
                      onChange={e => setDeliveryType(e.target.value as any)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                    >
                      <option value="standard">Standard Highway Lane (3-5 Days)</option>
                      <option value="express">Express Corridor Multiplier (1-2 Days)</option>
                      <option value="same-day">Hyperlocal Same-day Courier</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Scheduled Pickup Date</label>
                    <input
                      type="date"
                      required
                      value={pickupDate}
                      onChange={e => setPickupDate(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">Target Delivery Date</label>
                    <input
                      type="date"
                      required
                      value={deliveryDate}
                      onChange={e => setDeliveryDate(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white"
                    />
                  </div>
                </div>

                {/* Special Instructions */}
                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Special Delivery / Handling Notes</label>
                  <textarea
                    rows={2}
                    value={specialInstructions}
                    onChange={e => setSpecialInstructions(e.target.value)}
                    placeholder="e.g. Climate control refrigeration required. Forklift loading ready."
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                  ></textarea>
                </div>

                {/* Insurance & Payment gateway options */}
                <div className="grid sm:grid-cols-2 gap-6 p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl">
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Transit Insurance Options</span>
                    <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={insuranceOption}
                        onChange={e => setInsuranceOption(e.target.checked)}
                        className="rounded text-blue-600"
                      />
                      Include Full declaration liability protection (+$35.00)
                    </label>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Carriage Tariff Payment Mode</span>
                    <select
                      value={paymentMethod}
                      onChange={e => setPaymentMethod(e.target.value as any)}
                      className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs dark:text-white"
                    >
                      <option value="UPI">UPI Digital Wallet</option>
                      <option value="Credit Card">Credit Card Processing</option>
                      <option value="Debit Card">Debit Card Processing</option>
                      <option value="Net Banking">Net Banking</option>
                      <option value="Cash">Cash Handover on Delivery</option>
                    </select>
                  </div>
                </div>

                {/* Subtotal invoice and commit booking button */}
                <div className="flex justify-between items-center border-t border-slate-100 dark:border-slate-800 pt-5">
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-500">Calculated Freight Subtotal:</span>
                    <span className="font-display font-bold text-2xl text-blue-600 dark:text-blue-400">${bookingCost.toFixed(2)}</span>
                  </div>
                  <button
                    type="submit"
                    className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs px-6 py-3 rounded-xl transition shadow hover:scale-[1.01] cursor-pointer"
                  >
                    Authorize Carriage Order
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ================= MY CONSIGNMENTS HISTORY & TRACK ================= */}
          {activeTab === 'history' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Carriage Cargo Explorer</h2>
                  <p className="text-xs text-slate-500">Inspect historical records, scan milestones, and review delivery details</p>
                </div>

                {/* Search / Filters */}
                <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                  <div className="relative shrink-0">
                    <input
                      type="text"
                      placeholder="Filter by tracking #"
                      value={searchHistory}
                      onChange={e => setSearchHistory(e.target.value)}
                      className="pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none dark:text-white placeholder-slate-400"
                    />
                    <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="in transit">In Transit</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {/* Grid split */}
              <div className="grid md:grid-cols-12 gap-6">
                
                {/* List portion */}
                <div className="md:col-span-5 space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {filteredHistory.length === 0 ? (
                    <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl text-xs text-slate-400">
                      No matching consignments.
                    </div>
                  ) : (
                    filteredHistory.map(s => (
                      <div
                        key={s.id}
                        onClick={() => setSelectedShipment(s)}
                        className={`p-4 bg-white dark:bg-slate-900 rounded-xl shadow-sm border cursor-pointer transition-all ${
                          selectedShipment?.id === s.id
                            ? 'border-blue-600 bg-blue-50/10'
                            : 'border-slate-100 dark:border-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex justify-between text-xs items-center">
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{s.trackingNumber}</span>
                          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400 font-bold">
                            {s.status}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-2">{s.packageType}</p>
                        <div className="flex justify-between items-center text-[10px] text-slate-500 mt-4 border-t border-slate-50 dark:border-slate-800 pt-2">
                          <span>Est. Arrival: {new Date(s.estimatedDelivery).toLocaleDateString()}</span>
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-300">${s.shippingCost.toFixed(2)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Live tracking view on selection */}
                <div className="md:col-span-7">
                  {selectedShipment ? (
                    <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
                      <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-4">
                        <div>
                          <span className="text-[10px] font-mono uppercase text-slate-400">Selected Cargo Code</span>
                          <h4 className="font-mono font-extrabold text-lg text-slate-900 dark:text-white leading-tight">{selectedShipment.trackingNumber}</h4>
                        </div>
                        <div className="text-right">
                          <span className="px-3 py-1 bg-blue-600 text-white rounded-full text-[10px] font-bold uppercase tracking-widest">{selectedShipment.status}</span>
                          <p className="text-[10px] text-slate-400 font-mono mt-1">Cost: ${selectedShipment.shippingCost.toFixed(2)}</p>
                        </div>
                      </div>

                      {/* Interactive Route SVG Map Visual */}
                      <div className="bg-slate-50 dark:bg-slate-950 rounded-xl p-4 border border-slate-100 dark:border-slate-800 flex flex-col justify-between h-44 relative overflow-hidden">
                        <span className="text-[9px] uppercase tracking-wider text-slate-400 font-mono font-semibold">Active Lane Vector Tracking</span>
                        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 350 120">
                          <path d="M 40 80 Q 175 20 310 80" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeDasharray="4,4" />
                          <circle cx="40" cy="80" r="5" fill="#2563eb" />
                          <circle cx="310" cy="80" r="5" fill="#10b981" />
                          {selectedShipment.status !== 'Delivered' && (
                            <g>
                              <circle cx="160" cy="45" r="6" fill="#f97316" className="status-pulse" />
                              <circle cx="160" cy="45" r="10" fill="none" stroke="#f97316" strokeWidth="1.5" className="status-pulse" />
                            </g>
                          )}
                        </svg>
                        <div className="flex justify-between relative z-10 text-[9px] font-bold">
                          <div className="bg-white/85 dark:bg-slate-900/90 p-1 rounded max-w-[100px] truncate">Origin: {selectedShipment.pickupAddress}</div>
                          <div className="bg-white/85 dark:bg-slate-900/90 p-1 rounded max-w-[100px] truncate">Dest: {selectedShipment.destinationAddress}</div>
                        </div>
                      </div>

                      {/* Timeline List */}
                      <div className="space-y-4">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Route Milestone Timeline</span>
                        <div className="relative border-l-2 border-slate-100 dark:border-slate-800 pl-4 space-y-4 ml-2">
                          {selectedShipment.timeline.map((item, idx) => (
                            <div key={idx} className="relative">
                              <span className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full bg-blue-600 border-2 border-white dark:border-slate-900"></span>
                              <div className="text-xs">
                                <div className="flex justify-between font-bold text-slate-800 dark:text-slate-200">
                                  <span>{item.status}</span>
                                  <span className="font-mono text-[9px] font-medium text-slate-400">
                                    {new Date(item.timestamp).toLocaleDateString()} {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                                <p className="text-slate-500 font-medium mt-0.5">Location: <span className="text-orange-600 font-bold">{item.location}</span></p>
                                <p className="text-[11px] text-slate-400 mt-1">{item.description}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Signature block if completed */}
                      {selectedShipment.status === 'Delivered' && selectedShipment.signature && (
                        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-xl space-y-2">
                          <div className="flex gap-1.5 items-center text-xs font-bold text-emerald-800 dark:text-emerald-300">
                            <ShieldCheck className="h-4.5 w-4.5" /> Handover Authorized Proof
                          </div>
                          <p className="text-[10px] text-slate-500">Delivery signed for and authorized on final arrival.</p>
                          <div className="bg-white dark:bg-slate-800 p-2 rounded border border-slate-100 dark:border-slate-700 max-w-[150px]">
                            <img src={selectedShipment.signature} alt="Customer Signature" className="h-12 w-auto object-contain dark:invert" />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-slate-100 dark:bg-slate-900/50 p-12 text-center rounded-2xl text-xs text-slate-400 border border-slate-100 dark:border-slate-800 font-medium">
                      Select any shipment from the left cargo roster to view real-time maps and route milestone details.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= INVOICES & BILLS PAYMENT ================= */}
          {activeTab === 'payments' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 border border-slate-100 dark:border-slate-800 shadow-sm animate-fade-in space-y-6">
              <div>
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Carriage Bill Invoices</h2>
                <p className="text-xs text-slate-500">Manage billing history, make card clearances, and download PDF line-item details</p>
              </div>

              {invoices.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-10">No invoice statements have been issued.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-mono text-[10px]">
                        <th className="pb-3">INVOICE NUMBER</th>
                        <th className="pb-3">SHIPMENT ID</th>
                        <th className="pb-3">AMOUNT DUE</th>
                        <th className="pb-3">DUE DATE</th>
                        <th className="pb-3">STATUS</th>
                        <th className="pb-3 text-right">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.map(inv => (
                        <tr key={inv.id} className="border-b border-slate-50 dark:border-slate-800/40 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all">
                          <td className="py-4 font-mono font-bold text-slate-850 dark:text-white">{inv.invoiceNumber}</td>
                          <td className="py-4 font-mono text-slate-500 text-[11px]">{inv.shipmentId}</td>
                          <td className="py-4 font-semibold text-slate-800 dark:text-slate-200">${inv.amount.toFixed(2)}</td>
                          <td className="py-4 text-slate-500">{new Date(inv.dueDate).toLocaleDateString()}</td>
                          <td className="py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                              inv.status === 'Paid'
                                ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30'
                                : 'bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/30'
                            }`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="py-4 text-right flex gap-1.5 justify-end">
                            <button
                              onClick={() => handleDownloadInvoicePDF(inv)}
                              className="p-1.5 rounded-lg border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-500 dark:text-slate-400 cursor-pointer"
                              title="Download PDF"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                            {inv.status !== 'Paid' && (
                              <button
                                onClick={() => handlePayInvoice(inv)}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-[10px] px-3 py-1 rounded-lg shadow-sm transition-all cursor-pointer uppercase tracking-wider"
                              >
                                Pay Now
                              </button>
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

          {/* ================= SUPPORT TICKETS PANEL ================= */}
          {activeTab === 'tickets' && (
            <div className="grid md:grid-cols-12 gap-6 animate-fade-in">
              
              {/* left list or view */}
              <div className="md:col-span-5 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4 max-h-[500px] overflow-y-auto">
                <div className="flex justify-between items-center pb-3 border-b border-slate-50 dark:border-slate-800">
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">Active Tickets</h3>
                  <button
                    onClick={() => setSelectedTicket(null)}
                    className="text-xs text-blue-600 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                  >
                    File New Ticket
                  </button>
                </div>

                {tickets.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">No support tickets filed yet.</p>
                ) : (
                  tickets.map(t => (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTicket(t)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition ${
                        selectedTicket?.id === t.id
                          ? 'border-blue-600 bg-blue-50/10'
                          : 'border-slate-100 dark:border-slate-800/60 hover:border-slate-200'
                      }`}
                    >
                      <div className="flex justify-between text-[10px] uppercase font-mono tracking-wider">
                        <span className="text-slate-400">ID: {t.id}</span>
                        <span className={`font-bold ${t.status === 'Closed' ? 'text-slate-500' : 'text-orange-500 animate-pulse'}`}>{t.status}</span>
                      </div>
                      <p className="text-xs font-bold mt-1 text-slate-800 dark:text-slate-100">{t.subject}</p>
                      <span className="text-[9px] text-slate-400 block mt-2">Opened: {new Date(t.createdAt).toLocaleDateString()}</span>
                    </div>
                  ))
                )}
              </div>

              {/* right file ticket form or ticket responses */}
              <div className="md:col-span-7">
                {selectedTicket ? (
                  /* Reply and conversation block */
                  <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                    <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-mono">Conversation Ticket</span>
                        <h4 className="font-display font-bold text-slate-850 dark:text-white text-sm">{selectedTicket.subject}</h4>
                      </div>
                      <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 rounded text-[10px] font-bold uppercase tracking-wider">
                        {selectedTicket.status}
                      </span>
                    </div>

                    {/* Messages roster */}
                    <div className="space-y-3 max-h-[250px] overflow-y-auto p-2 bg-slate-50 dark:bg-slate-950/50 rounded-xl border border-slate-100 dark:border-slate-800/50">
                      {selectedTicket.replies.map((reply, i) => (
                        <div
                          key={i}
                          className={`p-3 rounded-xl max-w-[85%] text-xs space-y-1 ${
                            reply.sender === 'customer'
                              ? 'bg-blue-600 text-white ml-auto'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 mr-auto border border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <p className="font-medium">{reply.message}</p>
                          <span className={`text-[8px] block text-right mt-1.5 ${reply.sender === 'customer' ? 'text-blue-100' : 'text-slate-400'}`}>
                            {new Date(reply.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleTicketReplySubmit} className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={replyMessage}
                        onChange={e => setReplyMessage(e.target.value)}
                        placeholder="Write message reply..."
                        className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-xl cursor-pointer"
                      >
                        <Send className="h-4.5 w-4.5" />
                      </button>
                    </form>
                  </div>
                ) : (
                  /* File new ticket form */
                  <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
                    <div>
                      <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">Submit Regional Help Desk Ticket</h3>
                      <p className="text-[11px] text-slate-500">Need specific custom quotes or custom handling compliance verification? Open a ticket below.</p>
                    </div>

                    {ticketSuccess && (
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 rounded-xl text-xs text-emerald-600 dark:text-emerald-400 font-semibold animate-fade-in">
                        Ticket submitted! Logistics support will reply here shortly.
                      </div>
                    )}

                    {ticketError && (
                      <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-xl text-xs text-red-600 dark:text-red-400 font-semibold">
                        {ticketError}
                      </div>
                    )}

                    <form onSubmit={handleCreateTicket} className="space-y-4">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-500 block mb-1">Subject Topic</label>
                        <input
                          type="text"
                          required
                          value={ticketSubject}
                          onChange={e => setTicketSubject(e.target.value)}
                          placeholder="e.g. Temperature Verification LTP4812"
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-500 block mb-1">Detailed Inquiry Message</label>
                        <textarea
                          rows={4}
                          required
                          value={ticketMessage}
                          onChange={e => setTicketMessage(e.target.value)}
                          placeholder="Provide all shipment codes or custom requirement compliance requests..."
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                        ></textarea>
                      </div>
                      <button
                        type="submit"
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs py-2.5 rounded-xl transition cursor-pointer"
                      >
                        Dispatch Ticket Inquiry
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= CONSULT LOGIBOT CHATBOT ================= */}
          {activeTab === 'chat' && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm animate-fade-in flex flex-col h-[520px]">
              
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="bg-gradient-to-tr from-blue-600 to-orange-500 p-2 rounded-xl text-white">
                    <MessageSquare className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white leading-tight">Consult LogiBot</h3>
                    <p className="text-[10px] text-emerald-500 font-semibold flex items-center gap-1 mt-0.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 status-pulse"></span> Intelligent Support Online
                    </p>
                  </div>
                </div>
              </div>

              {/* Messages Board */}
              <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-slate-50/50 dark:bg-slate-950/20">
                {chatMessages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex items-end gap-2.5 max-w-[80%] ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
                  >
                    <div className={`h-7 w-7 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 border ${
                      msg.sender === 'user'
                        ? 'bg-blue-100 border-blue-200 text-blue-700'
                        : 'bg-orange-100 border-orange-200 text-orange-700'
                    }`}>
                      {msg.sender === 'user' ? 'ME' : 'LB'}
                    </div>
                    <div className={`p-3.5 rounded-2xl text-xs space-y-1.5 shadow-sm border ${
                      msg.sender === 'user'
                        ? 'bg-blue-600 border-blue-700 text-white rounded-br-none'
                        : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-none'
                    }`}>
                      <p className="font-medium leading-relaxed">{msg.text}</p>
                      <span className={`text-[8px] block text-right ${msg.sender === 'user' ? 'text-blue-200' : 'text-slate-400'}`}>{msg.time}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Message Input Form */}
              <form onSubmit={handleLiveChatSend} className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-b-2xl flex gap-2">
                <input
                  type="text"
                  required
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  placeholder="Ask LogiBot: 'track LTP102948' or query shipping rates..."
                  className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs dark:text-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs px-4 rounded-xl shadow cursor-pointer transition flex items-center justify-center gap-1.5"
                >
                  <Send className="h-4 w-4" /> Send
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
