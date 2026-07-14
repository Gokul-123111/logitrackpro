import React, { useState } from 'react';
import { Search, MapPin, CheckCircle, Clock, Truck, Shield, HelpCircle, Phone, Mail, Award, Navigation, DollarSign } from 'lucide-react';
import { Shipment } from '../types';

interface HomeProps {
  onNavigate: (view: string) => void;
}

export default function Home({ onNavigate }: HomeProps) {
  // Public tracking states
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackedShipment, setTrackedShipment] = useState<Shipment | null>(null);
  const [trackingError, setTrackingError] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // FAQ states
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Contact form states
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSuccess, setContactSuccess] = useState(false);

  // Pricing calculator states
  const [calcWeight, setCalcWeight] = useState('10');
  const [calcType, setCalcType] = useState('standard');
  const [calcInsurance, setCalcInsurance] = useState(false);
  const [calcResult, setCalcResult] = useState<number | null>(null);

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingNumber.trim()) return;
    setIsSearching(true);
    setTrackingError('');
    setTrackedShipment(null);

    try {
      const response = await fetch(`/api/tracking/${trackingNumber.trim().toUpperCase()}`);
      if (!response.ok) {
        throw new Error('No shipment found with this tracking number.');
      }
      const data = await response.json();
      setTrackedShipment(data);
    } catch (err: any) {
      setTrackingError(err.message || 'Tracking search failed');
    } finally {
      setIsSearching(false);
    }
  };

  const calculateCost = (e: React.FormEvent) => {
    e.preventDefault();
    let base = 50 + Number(calcWeight) * 2;
    if (calcType === 'express') base *= 1.5;
    if (calcType === 'same-day') base *= 2.5;
    if (calcInsurance) base += 35;
    setCalcResult(Math.round(base * 100) / 100);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName || !contactEmail || !contactMessage) return;
    setContactSuccess(true);
    setTimeout(() => {
      setContactName('');
      setContactEmail('');
      setContactMessage('');
      setContactSuccess(false);
    }, 4000);
  };

  const faqData = [
    {
      q: 'How does the auto-tracking system operate?',
      a: 'Once your cargo is logged, the tracking engine publishes real-time coordinate streams, and the dashboard automatically reflects location transitions from pickup to final door signature.',
    },
    {
      q: 'What distinguishes standard vs. express transport?',
      a: 'Express transit prioritizes air cargo or dedicated containers with next-day scheduling, while standard transit aligns with regular long-haul truck lanes optimized for cost.',
    },
    {
      q: 'Are custom dimensions or hazardous cargo supported?',
      a: 'Yes, LogiTrack Pro features heavy-capacity container vehicles and safety certifications. Submit special requirements inside your Support Ticket portal.',
    },
    {
      q: 'Is cargo insurance available?',
      a: 'Absolutely. We offer comprehensive liability insurance options covering 100% of declared value, which can be toggled on during real-time booking.',
    }
  ];

  const getStatusProgress = (status: string) => {
    const steps = ['Pending', 'Confirmed', 'Picked Up', 'In Warehouse', 'Dispatched', 'In Transit', 'Out For Delivery', 'Delivered'];
    const idx = steps.indexOf(status);
    if (idx === -1) return 10;
    return Math.round(((idx + 1) / steps.length) * 100);
  };

  return (
    <div className="bg-transparent text-slate-900 dark:text-slate-100 min-h-screen transition-colors duration-200">
      
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-20 pb-24 md:pt-28 md:pb-36 bg-gradient-to-b from-blue-900/10 via-blue-950/5 to-transparent dark:from-blue-950/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid md:grid-cols-12 gap-12 items-center">
            {/* Value Proposition */}
            <div className="md:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-100 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 rounded-full text-xs font-semibold uppercase tracking-wider">
                <Award className="h-3.5 w-3.5" /> Multi-Modal Global Logistics
              </div>
              <h1 className="font-display font-bold text-4xl sm:text-5xl md:text-6xl text-slate-900 dark:text-white leading-tight tracking-tight">
                Global Freight, <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-orange-500">
                  Tracked In Real-Time
                </span>
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-base sm:text-lg max-w-xl">
                Unlock frictionless supply chains with LogiTrack Pro. Instantly book shipments, automate billing, manage fleet distribution, and secure absolute proof of delivery.
              </p>
              
              <div className="flex flex-wrap gap-4 pt-2">
                <button
                  onClick={() => onNavigate('login')}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-sans font-medium px-6 py-3 rounded-lg shadow-md hover:scale-[1.02] transition-all cursor-pointer"
                >
                  Book a Shipment Now
                </button>
                <a
                  href="#pricing-calc"
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium px-6 py-3 rounded-lg transition-all cursor-pointer flex items-center gap-2"
                >
                  Calculate Shipping Rate
                </a>
              </div>
            </div>

            {/* Live Tracking Widget */}
            <div className="md:col-span-5">
              <div className="glass-card rounded-2xl p-6 sm:p-8">
                <h3 className="font-display font-semibold text-xl text-slate-900 dark:text-white mb-2">
                  Track Cargo Instantly
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
                  Enter tracking code to query active lanes (Try: <span className="font-mono text-blue-600 dark:text-blue-400 font-semibold">LTP102948</span> or <span className="font-mono text-blue-600 dark:text-blue-400 font-semibold">LTP481203</span>)
                </p>

                <form onSubmit={handleTrackSubmit} className="space-y-4">
                  <div className="relative">
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={e => setTrackingNumber(e.target.value)}
                      placeholder="e.g. LTP102948"
                      className="w-full pl-11 pr-4 py-3 glass-input rounded-xl focus:outline-none font-mono text-sm tracking-wide dark:text-white placeholder-slate-400"
                    />
                    <Search className="absolute left-4 top-3.5 h-4.5 w-4.5 text-slate-400" />
                  </div>

                  <button
                    type="submit"
                    disabled={isSearching}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-xl shadow transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isSearching ? 'Locating Cargo...' : 'Track Package'}
                  </button>
                </form>

                {trackingError && (
                  <div className="mt-4 p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-xl text-xs text-red-600 dark:text-red-400 font-medium">
                    {trackingError}
                  </div>
                )}

                {/* Tracking Result Panel */}
                {trackedShipment && (
                  <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4 animate-fade-in">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Tracking Code</span>
                        <p className="font-mono font-bold text-slate-900 dark:text-white">{trackedShipment.trackingNumber}</p>
                      </div>
                      <span className="px-2.5 py-1 bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 rounded-full text-[10px] font-bold uppercase tracking-wider">
                        {trackedShipment.status}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                        <span>Departed</span>
                        <span>Delivered</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-blue-600 to-orange-500 h-full transition-all duration-500"
                          style={{ width: `${getStatusProgress(trackedShipment.status)}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Location details */}
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400 font-medium">Last Location</span>
                        <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-orange-500 shrink-0" /> {trackedShipment.currentLocation}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium">Estimated Delivery</span>
                        <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 flex items-center gap-1">
                          <Clock className="h-3 w-3 text-blue-500 shrink-0" /> {new Date(trackedShipment.estimatedDelivery).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {/* Quick Timeline list */}
                    <div className="bg-white/20 dark:bg-slate-950/40 p-3 backdrop-blur-sm rounded-xl space-y-2 max-h-36 overflow-y-auto border border-white/25 dark:border-slate-800/60">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Route Milestones</p>
                      {trackedShipment.timeline.map((t, idx) => (
                        <div key={idx} className="flex gap-2 text-[11px] items-start">
                          <div className="h-2 w-2 rounded-full bg-blue-500 mt-1 shrink-0"></div>
                          <div>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{t.status}</span> - <span className="text-slate-500">{t.location}</span>
                            <p className="text-[9px] text-slate-400 mt-0.5">{t.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. STATS BAR */}
      <section className="glass-panel border-y border-slate-150 dark:border-slate-800/40 py-10 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-3xl sm:text-4xl font-display font-bold text-blue-600 dark:text-blue-400">25M+</p>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 uppercase tracking-wider font-medium">Packages Delivered</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-display font-bold text-orange-500">150+</p>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 uppercase tracking-wider font-medium">Countries Connected</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-display font-bold text-blue-600 dark:text-blue-400">12,000+</p>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 uppercase tracking-wider font-medium">Active Fleet Assets</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-display font-bold text-orange-500">99.8%</p>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 uppercase tracking-wider font-medium">On-Time Accuracy</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CORE SERVICES */}
      <section className="py-20 md:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-tight">
            Comprehensive Logistics Solutions
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            From smart courier express shipments to multi-modal oceanic container lines, we handle your cargo with advanced systems and absolute safety.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {/* Card 1 */}
          <div className="glass-card p-8 rounded-2xl hover:shadow-lg hover:scale-[1.02] transition-all duration-300">
            <div className="h-12 w-12 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-6">
              <Truck className="h-6 w-6" />
            </div>
            <h4 className="font-display font-semibold text-lg text-slate-900 dark:text-white mb-2">Express Ground Logistics</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Reliable local and long-haul transportation using state-of-the-art vehicles equipped with automated temperature controls and location transponders.
            </p>
          </div>

          {/* Card 2 */}
          <div className="glass-card p-8 rounded-2xl hover:shadow-lg hover:scale-[1.02] transition-all duration-300">
            <div className="h-12 w-12 rounded-xl bg-orange-100 dark:bg-orange-950 text-orange-500 flex items-center justify-center mb-6">
              <Shield className="h-6 w-6" />
            </div>
            <h4 className="font-display font-semibold text-lg text-slate-900 dark:text-white mb-2">High-Value Cargo Security</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Full declaration insurance, anti-tampering container tags, secure locked courier vehicles, and complete driver background screening for peace of mind.
            </p>
          </div>

          {/* Card 3 */}
          <div className="glass-card p-8 rounded-2xl hover:shadow-lg hover:scale-[1.02] transition-all duration-300">
            <div className="h-12 w-12 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-6">
              <Navigation className="h-6 w-6" />
            </div>
            <h4 className="font-display font-semibold text-lg text-slate-900 dark:text-white mb-2">GPS Multi-Milestone Tracking</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Access coordinates updates at every stop. Get real-time text alerts when packages transition, plus digital signature proof uploaded on arrival.
            </p>
          </div>
        </div>
      </section>

      {/* 4. FLEET SELECTION */}
      <section className="glass-panel py-20 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
            <h2 className="font-display font-bold text-3xl text-slate-900 dark:text-white">Our Precision Fleet</h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              We leverage diverse weight and speed classifications to streamline deliveries.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            {[
              { type: 'Container', weight: 'Up to 25 Tons', speed: 'Long-haul Highway', color: 'border-blue-500 bg-blue-50/20' },
              { type: 'Truck', weight: 'Up to 10 Tons', speed: 'Regional Lanes', color: 'border-orange-500 bg-orange-50/10' },
              { type: 'Mini Truck', weight: 'Up to 3 Tons', speed: 'Metro Logistics', color: 'border-blue-500 bg-blue-50/20' },
              { type: 'Van', weight: 'Up to 1.5 Tons', speed: 'Same-day Delivery', color: 'border-orange-500 bg-orange-50/10' },
              { type: 'Bike', weight: 'Up to 80 Kg', speed: 'Instant Hyperlocal', color: 'border-blue-500 bg-blue-50/20' },
            ].map((f, i) => (
              <div key={i} className={`p-5 rounded-2xl border text-center ${f.color} shadow-sm glass-card hover:shadow-md transition-all duration-300`}>
                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest block mb-2">{f.speed}</span>
                <p className="font-display font-bold text-slate-900 dark:text-white text-lg">{f.type}</p>
                <div className="h-[1px] w-8 bg-slate-200 dark:bg-slate-700 mx-auto my-3"></div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Load Capacity: <br /><strong className="text-slate-700 dark:text-slate-200">{f.weight}</strong></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. PRICING CALCULATOR */}
      <section id="pricing-calc" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-12 gap-12 items-center">
          <div className="md:col-span-6 space-y-5">
            <h3 className="font-display font-bold text-3xl text-slate-900 dark:text-white tracking-tight">
              Honest, Transparent Pricing
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Use our auto-rate calculator to estimate transit costs. Rates depend directly on total weight, dimensions classification, speed multipliers, and optional insurance coverage. No hidden fees or terminal surcharges.
            </p>
            <div className="space-y-3">
              <div className="flex gap-2.5 items-center text-sm font-medium text-slate-700 dark:text-slate-300">
                <CheckCircle className="h-5 w-5 text-orange-500 shrink-0" /> Zero Fuel-Surcharge Volatility
              </div>
              <div className="flex gap-2.5 items-center text-sm font-medium text-slate-700 dark:text-slate-300">
                <CheckCircle className="h-5 w-5 text-orange-500 shrink-0" /> Dynamic Volume Multipliers
              </div>
              <div className="flex gap-2.5 items-center text-sm font-medium text-slate-700 dark:text-slate-300">
                <CheckCircle className="h-5 w-5 text-orange-500 shrink-0" /> Clear Line-Item Invoice Billing
              </div>
            </div>
          </div>

          {/* Calculator Card */}
          <div className="md:col-span-6">
            <div className="glass-card rounded-2xl p-6 sm:p-8">
              <h4 className="font-display font-semibold text-lg text-slate-900 dark:text-white mb-5 flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-blue-600" /> Rate Estimator
              </h4>
              <form onSubmit={calculateCost} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Package Weight (Kg)</label>
                  <input
                    type="number"
                    value={calcWeight}
                    onChange={e => setCalcWeight(e.target.value)}
                    min="1"
                    className="w-full px-4 py-2.5 glass-input rounded-xl focus:outline-none text-sm dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Transit Classification</label>
                  <select
                    value={calcType}
                    onChange={e => setCalcType(e.target.value)}
                    className="w-full px-4 py-2.5 glass-input rounded-xl focus:outline-none text-sm dark:text-white"
                  >
                    <option value="standard">Standard Highway (3-5 Days)</option>
                    <option value="express">Express Corridor (1-2 Days)</option>
                    <option value="same-day">Hyperlocal Same-Day Express</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 py-1">
                  <input
                    type="checkbox"
                    id="insurance"
                    checked={calcInsurance}
                    onChange={e => setCalcInsurance(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="insurance" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Include Comprehensive Cargo Protection (+$35.00)
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl transition-colors text-sm cursor-pointer"
                >
                  Calculate Cost
                </button>
              </form>

              {calcResult !== null && (
                <div className="mt-5 p-4 bg-blue-600/10 dark:bg-blue-950/20 border border-blue-500/20 rounded-xl flex justify-between items-center animate-fade-in backdrop-blur-xs">
                  <span className="text-xs font-medium text-blue-800 dark:text-blue-300">Estimated Shipping Cost:</span>
                  <span className="font-display font-bold text-xl text-blue-700 dark:text-blue-400">${calcResult.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6. FAQ & NEWS */}
      <section className="glass-panel py-20 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-12">
          
          {/* FAQ panel */}
          <div>
            <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white mb-6">Frequently Asked Questions</h3>
            <div className="space-y-4">
              {faqData.map((faq, idx) => (
                <div
                  key={idx}
                  className="glass-card rounded-xl overflow-hidden hover:border-blue-400/50 transition-colors duration-250"
                >
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full flex justify-between items-center px-5 py-4 text-left font-sans text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                  >
                    <span className="flex items-center gap-2"><HelpCircle className="h-4.5 w-4.5 text-blue-500" /> {faq.q}</span>
                    <span className="font-bold text-lg text-slate-400">{openFaq === idx ? '−' : '+'}</span>
                  </button>
                  {openFaq === idx && (
                    <div className="px-5 pb-4 pt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed border-t border-slate-50 dark:border-slate-700">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Latest news */}
          <div>
            <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white mb-6">Latest Supply Intelligence</h3>
            <div className="space-y-4">
              {[
                { title: 'The Drive Towards Zero-Emission Fleet Fleets', date: 'July 11, 2026', readTime: '4 min read', summary: 'How eco-legislation is driving multi-modal logistics carriers to adapt electric vans and bio-fuel trucks.' },
                { title: 'Optimizing Micro-Warehouse Hubs for Metro Areas', date: 'June 28, 2026', readTime: '5 min read', summary: 'Unlocking same-day cargo delivery times by shifting larger containers into local modular urban warehouses.' },
              ].map((news, i) => (
                <div key={i} className="glass-card p-5 rounded-xl shadow-sm space-y-2 hover:border-orange-400/45 transition-colors duration-250">
                  <div className="flex gap-2 text-[10px] font-bold uppercase tracking-wider text-orange-500">
                    <span>{news.date}</span> • <span>{news.readTime}</span>
                  </div>
                  <h4 className="font-display font-bold text-slate-900 dark:text-white text-sm hover:text-blue-600 cursor-pointer">{news.title}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{news.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. CONTACT FORM */}
      <section className="py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass-card rounded-2xl p-6 sm:p-10 text-center space-y-6">
          <div className="max-w-xl mx-auto space-y-2">
            <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Have Questions? Reach Out</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Our support team answers questions within minutes. Send a query and we will secure answers immediately.
            </p>
          </div>

          <form onSubmit={handleContactSubmit} className="grid sm:grid-cols-2 gap-4 text-left max-w-2xl mx-auto">
            <div>
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">Your Name</label>
              <input
                type="text"
                required
                value={contactName}
                onChange={e => setContactName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">Email Address</label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={e => setContactEmail(e.target.value)}
                placeholder="email@company.com"
                className="w-full px-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">Message</label>
              <textarea
                required
                rows={4}
                value={contactMessage}
                onChange={e => setContactMessage(e.target.value)}
                placeholder="How can our logistics team support you today?"
                className="w-full px-4 py-2.5 glass-input rounded-xl text-xs dark:text-white focus:outline-none"
              ></textarea>
            </div>

            <button
              type="submit"
              className="sm:col-span-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow cursor-pointer transition-colors text-xs text-center"
            >
              Submit Support Query
            </button>
          </form>

          {contactSuccess && (
            <div className="max-w-2xl mx-auto p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 rounded-xl text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              Thank you! Your contact message has been dispatched successfully. One of our regional coordinators will respond shortly.
            </div>
          )}
        </div>
      </section>

      {/* 8. FOOTER */}
      <footer className="bg-slate-950 text-slate-400 py-12 border-t border-slate-900 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="space-y-4 col-span-2 md:col-span-1">
            <span className="font-display font-bold text-white text-lg">LogiTrack<span className="text-orange-500">Pro</span></span>
            <p className="text-xs text-slate-500 leading-relaxed">
              Industrial ground, marine, and aerospace logistics tracking solutions. Supporting seamless supply routing around the globe.
            </p>
          </div>
          <div>
            <h5 className="text-white text-xs font-bold uppercase tracking-widest mb-4">Lanes & Routing</h5>
            <ul className="text-xs space-y-2">
              <li><a href="#" className="hover:text-white">Ground Highway Transit</a></li>
              <li><a href="#" className="hover:text-white">Express Freight</a></li>
              <li><a href="#" className="hover:text-white">Custom Clearance</a></li>
              <li><a href="#" className="hover:text-white">Global Warehousing</a></li>
            </ul>
          </div>
          <div>
            <h5 className="text-white text-xs font-bold uppercase tracking-widest mb-4">Company</h5>
            <ul className="text-xs space-y-2">
              <li><a href="#" className="hover:text-white">About Us</a></li>
              <li><a href="#" className="hover:text-white">Careers</a></li>
              <li><a href="#" className="hover:text-white">Safety Compliances</a></li>
              <li><a href="#" className="hover:text-white">Partners</a></li>
            </ul>
          </div>
          <div>
            <h5 className="text-white text-xs font-bold uppercase tracking-widest mb-4">Inquiries</h5>
            <ul className="text-xs space-y-2">
              <li className="flex items-center gap-1"><Phone className="h-3 w-3" /> +1 (555) 019-2831</li>
              <li className="flex items-center gap-1"><Mail className="h-3 w-3" /> support@logitrack.com</li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-900 mt-10 pt-6 text-center text-[10px] text-slate-600 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>© 2026 LogiTrack Pro. All Corporate Rights Reserved.</p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-slate-400">Terms of Carriage</a>
            <a href="#" className="hover:text-slate-400">Privacy Policy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
