import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db, User, Shipment, Vehicle, Payment, Invoice, SupportTicket, Notification, TimelineUpdate } from './server/db.js';

// Extend Express Request interface to include authenticated user
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: 'admin' | 'customer' | 'driver';
    name: string;
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Middleware: Authenticate Request via Token
  const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const decoded = db.verifyToken(token);
    if (!decoded) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }

    req.user = decoded;
    next();
  };

  // Middleware: Authorize Roles
  const requireRole = (roles: ('admin' | 'customer' | 'driver')[]) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Unauthorized role' });
      }
      next();
    };
  };

  // ==========================================
  // AUTHENTICATION APIs
  // ==========================================

  // Customer Registration
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { email, password, name, phone, companyName, address } = req.body;

    if (!email || !password || !name || !phone) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const users = db.getUsers();
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const userId = `u-${Date.now()}`;
    const newUser: User = {
      id: userId,
      email: email.toLowerCase(),
      passwordHash: db.hashPassword(password),
      role: 'customer',
      name,
      phone,
      createdAt: new Date().toISOString(),
    };

    db.addUser(newUser);
    db.addCustomer({
      userId,
      companyName: companyName || '',
      address: address || '',
      balance: 0.0,
    });

    // Send welcome notification
    db.addNotification({
      id: `n-${Date.now()}`,
      userId,
      title: 'Welcome to LogiTrack Pro!',
      message: 'Your account is registered successfully. Book your first shipment now!',
      read: false,
      createdAt: new Date().toISOString(),
    });

    const token = db.generateToken({
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
      name: newUser.name,
    });

    res.status(201).json({
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
        name: newUser.name,
        phone: newUser.phone,
      },
    });
  });

  // Role-Based Login (Admin, Customer, Driver)
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const users = db.getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!user || user.passwordHash !== db.hashPassword(password)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = db.generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        phone: user.phone,
      },
    });
  });

  // Get Profile info
  app.get('/api/auth/me', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
    const user = db.getUsers().find(u => u.id === req.user!.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    let profile: any = {};
    if (user.role === 'customer') {
      profile = db.getCustomers().find(c => c.userId === user.id) || {};
    } else if (user.role === 'driver') {
      profile = db.getDrivers().find(d => d.userId === user.id) || {};
    }

    res.json({
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      phone: user.phone,
      profile,
    });
  });

  // Forgot Password (Simulated reset)
  app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const user = db.getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(404).json({ error: 'No account associated with this email' });
    }

    // Return a mockup verification code
    res.json({
      message: 'Reset verification code has been dispatched to your email (simulated).',
      code: 'LTP-9284',
    });
  });

  // Reset Password
  app.post('/api/auth/reset-password', (req: Request, res: Response) => {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: 'Email, verification code and new password are required' });
    }

    if (code !== 'LTP-9284') {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    const users = db.getUsers();
    const idx = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (idx === -1) return res.status(404).json({ error: 'User not found' });

    users[idx].passwordHash = db.hashPassword(newPassword);
    db.addUser(users[idx]); // Resaves database state

    res.json({ message: 'Password has been updated successfully.' });
  });

  // ==========================================
  // SHIPMENT APIs (Booking, History, Timeline)
  // ==========================================

  // Get Shipments based on role
  app.get('/api/shipments', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const shipments = db.getShipments();

    if (user.role === 'admin') {
      return res.json(shipments);
    } else if (user.role === 'customer') {
      return res.json(shipments.filter(s => s.customerId === user.id));
    } else if (user.role === 'driver') {
      return res.json(shipments.filter(s => s.driverId === user.id));
    }

    res.status(400).json({ error: 'Invalid operation' });
  });

  // Get specific shipment details
  app.get('/api/shipments/:id', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const shipment = db.getShipments().find(s => s.id === req.params.id);
    if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

    // Validate ownership
    if (req.user!.role === 'customer' && shipment.customerId !== req.user!.id) {
      return res.status(403).json({ error: 'Unauthorized to view this shipment' });
    }
    if (req.user!.role === 'driver' && shipment.driverId !== req.user!.id) {
      return res.status(403).json({ error: 'Unauthorized to view this shipment' });
    }

    res.json(shipment);
  });

  // Book a shipment (Customer)
  app.post('/api/shipments', authenticateToken, requireRole(['customer']), (req: AuthenticatedRequest, res: Response) => {
    const {
      pickupAddress,
      destinationAddress,
      packageType,
      packageWeight,
      dimensions,
      deliveryType,
      insuranceOption,
      pickupDate,
      deliveryDate,
      specialInstructions,
      paymentMethod,
    } = req.body;

    if (!pickupAddress || !destinationAddress || !packageType || !packageWeight || !pickupDate || !deliveryDate) {
      return res.status(400).json({ error: 'Required fields are missing' });
    }

    // Automatically calculate shipping cost
    // Base cost: $50, Weight: $2 per kg, Express multiplier: x1.5, Same-day multiplier: x2.5, Insurance: +$35
    let cost = 50 + Number(packageWeight) * 2;
    if (deliveryType === 'express') cost *= 1.5;
    if (deliveryType === 'same-day') cost *= 2.5;
    if (insuranceOption) cost += 35;
    cost = Math.round(cost * 100) / 100;

    const trackingNum = db.generateTrackingNumber();
    const shipmentId = `s-${Date.now()}`;

    // Auto-assign any available driver whose vehicle can support this capacity
    const drivers = db.getDrivers().filter(d => d.status === 'available');
    let assignedDriverId: string | undefined = undefined;
    if (drivers.length > 0) {
      // Find driver with matching vehicle weight capacity
      const vehicles = db.getVehicles();
      const compatibleDriver = drivers.find(d => {
        const v = vehicles.find(veh => veh.id === d.vehicleId);
        return v && v.capacity >= packageWeight;
      });
      if (compatibleDriver) {
        assignedDriverId = compatibleDriver.userId;
        compatibleDriver.status = 'on_delivery';
      }
    }

    const newShipment: Shipment = {
      id: shipmentId,
      trackingNumber: trackingNum,
      customerId: req.user!.id,
      pickupAddress,
      destinationAddress,
      packageType,
      packageWeight: Number(packageWeight),
      dimensions: dimensions || 'Standard Box',
      deliveryType: deliveryType || 'standard',
      insuranceOption: !!insuranceOption,
      pickupDate,
      deliveryDate,
      specialInstructions: specialInstructions || '',
      shippingCost: cost,
      status: 'Pending',
      driverId: assignedDriverId,
      paymentStatus: paymentMethod === 'Cash' ? 'Pending' : 'Paid',
      paymentMethod: paymentMethod || 'UPI',
      currentLocation: pickupAddress,
      estimatedDelivery: new Date(deliveryDate).toISOString(),
      createdAt: new Date().toISOString(),
      timeline: [
        {
          status: 'Pending',
          location: pickupAddress,
          description: 'Shipment booking submitted and awaiting dispatch verification.',
          timestamp: new Date().toISOString(),
        },
      ],
    };

    db.addShipment(newShipment);

    // Create Invoice
    const invoiceId = `inv-${Date.now()}`;
    const invoiceNum = `INV-2026-${Math.floor(100 + Math.random() * 900)}`;
    db.addInvoice({
      id: invoiceId,
      invoiceNumber: invoiceNum,
      shipmentId: shipmentId,
      customerId: req.user!.id,
      amount: cost,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 10 days
      status: paymentMethod === 'Cash' ? 'Unpaid' : 'Paid',
    });

    // Create Payment record if completed online
    if (paymentMethod !== 'Cash') {
      db.addPayment({
        id: `p-${Date.now()}`,
        shipmentId,
        customerId: req.user!.id,
        amount: cost,
        method: paymentMethod || 'UPI',
        status: 'Completed',
        date: new Date().toISOString(),
      });
    }

    // Dispatch Notification
    db.addNotification({
      id: `n-${Date.now()}`,
      userId: req.user!.id,
      title: 'New Shipment Booked!',
      message: `Shipment booked successfully. Tracking Number: ${trackingNum}. Cost: $${cost}`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json(newShipment);
  });

  // Public Tracking API
  app.get('/api/tracking/:trackingNumber', (req: Request, res: Response) => {
    const shipment = db.getShipments().find(s => s.trackingNumber.toUpperCase() === req.params.trackingNumber.toUpperCase());
    if (!shipment) return res.status(404).json({ error: 'Shipment tracking number not found' });
    res.json(shipment);
  });

  // ==========================================
  // DRIVER APIs
  // ==========================================

  // Update Shipment Status (Driver / Admin)
  app.put('/api/shipments/:id/status', authenticateToken, requireRole(['driver', 'admin']), (req: AuthenticatedRequest, res: Response) => {
    const { status, location, description } = req.body;
    if (!status || !location || !description) {
      return res.status(400).json({ error: 'Status, location and description are required' });
    }

    const shipment = db.getShipments().find(s => s.id === req.params.id);
    if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

    // Verify driver is the assigned one
    if (req.user!.role === 'driver' && shipment.driverId !== req.user!.id) {
      return res.status(403).json({ error: 'Unauthorized to update this shipment' });
    }

    // Add entry to timeline
    const timelineEntry: TimelineUpdate = {
      status,
      location,
      description,
      timestamp: new Date().toISOString(),
    };

    const updatedTimeline = [...shipment.timeline, timelineEntry];
    const updatePayload: Partial<Shipment> = {
      status,
      currentLocation: location,
      timeline: updatedTimeline,
    };

    // If delivered, update driver status back to available
    if (status === 'Delivered') {
      updatePayload.paymentStatus = 'Paid'; // Handover payment complete
      if (shipment.driverId) {
        const dProfile = db.getDrivers().find(d => d.userId === shipment.driverId);
        if (dProfile) dProfile.status = 'available';
      }
    }

    const updatedShipment = db.updateShipment(shipment.id, updatePayload);

    // Notify Customer
    db.addNotification({
      id: `n-${Date.now()}`,
      userId: shipment.customerId,
      title: `Shipment Update: ${status}`,
      message: `Your package (${shipment.trackingNumber}) is now: ${status} in ${location}.`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    res.json(updatedShipment);
  });

  // Upload proof of delivery and signature (Driver)
  app.put('/api/shipments/:id/pod', authenticateToken, requireRole(['driver']), (req: AuthenticatedRequest, res: Response) => {
    const { signature, proofImage } = req.body;
    if (!signature) {
      return res.status(400).json({ error: 'Signature is required for delivery proof' });
    }

    const shipment = db.getShipments().find(s => s.id === req.params.id);
    if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

    if (shipment.driverId !== req.user!.id) {
      return res.status(403).json({ error: 'Unauthorized operation' });
    }

    // Add final delivered timeline entry if not already set
    const updatedTimeline = [...shipment.timeline];
    if (shipment.status !== 'Delivered') {
      updatedTimeline.push({
        status: 'Delivered',
        location: shipment.destinationAddress,
        description: 'Successfully delivered. Proof of delivery and signature uploaded.',
        timestamp: new Date().toISOString(),
      });
    }

    const updatedShipment = db.updateShipment(shipment.id, {
      status: 'Delivered',
      signature,
      proofImage: proofImage || 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=600',
      timeline: updatedTimeline,
      paymentStatus: 'Paid',
    });

    // Update driver status back to available
    const dProfile = db.getDrivers().find(d => d.userId === req.user!.id);
    if (dProfile) dProfile.status = 'available';

    // Notify Customer
    db.addNotification({
      id: `n-${Date.now()}`,
      userId: shipment.customerId,
      title: `Shipment Delivered!`,
      message: `Congratulations! Shipment ${shipment.trackingNumber} was successfully delivered and signed.`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    res.json(updatedShipment);
  });

  // ==========================================
  // VEHICLE MANAGEMENT APIs (Admin / Driver)
  // ==========================================

  app.get('/api/vehicles', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    res.json(db.getVehicles());
  });

  app.post('/api/vehicles', authenticateToken, requireRole(['admin']), (req: AuthenticatedRequest, res: Response) => {
    const { vehicleNumber, vehicleType, capacity, availability } = req.body;
    if (!vehicleNumber || !vehicleType || !capacity) {
      return res.status(400).json({ error: 'Vehicle number, type and capacity are required' });
    }

    const newVehicle: Vehicle = {
      id: `v-${Date.now()}`,
      vehicleNumber,
      vehicleType,
      capacity: Number(capacity),
      availability: availability === undefined ? true : !!availability,
    };

    db.addVehicle(newVehicle);
    res.status(201).json(newVehicle);
  });

  app.put('/api/vehicles/:id', authenticateToken, requireRole(['admin']), (req: AuthenticatedRequest, res: Response) => {
    const updated = db.updateVehicle(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Vehicle not found' });
    res.json(updated);
  });

  // ==========================================
  // INVOICES & PAYMENTS APIs (Customer / Admin)
  // ==========================================

  app.get('/api/invoices', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const invoices = db.getInvoices();
    if (req.user!.role === 'admin') {
      res.json(invoices);
    } else {
      res.json(invoices.filter(inv => inv.customerId === req.user!.id));
    }
  });

  app.get('/api/payments', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const payments = db.getPayments();
    if (req.user!.role === 'admin') {
      res.json(payments);
    } else {
      res.json(payments.filter(p => p.customerId === req.user!.id));
    }
  });

  // Process a standard invoice payment
  app.post('/api/payments', authenticateToken, requireRole(['customer']), (req: AuthenticatedRequest, res: Response) => {
    const { shipmentId, invoiceId, amount, method } = req.body;
    if (!shipmentId || !amount || !method) {
      return res.status(400).json({ error: 'Shipment, amount and method are required' });
    }

    // Add Payment Record
    const paymentId = `p-${Date.now()}`;
    const newPayment: Payment = {
      id: paymentId,
      shipmentId,
      customerId: req.user!.id,
      amount: Number(amount),
      method,
      status: 'Completed',
      date: new Date().toISOString(),
    };
    db.addPayment(newPayment);

    // Update Invoice status
    if (invoiceId) {
      db.updateInvoice(invoiceId, { status: 'Paid' });
    } else {
      // Find matching invoice
      const matchingInv = db.getInvoices().find(i => i.shipmentId === shipmentId);
      if (matchingInv) {
        db.updateInvoice(matchingInv.id, { status: 'Paid' });
      }
    }

    // Trigger Notification
    db.addNotification({
      id: `n-${Date.now()}`,
      userId: req.user!.id,
      title: 'Payment Successful',
      message: `Your payment of $${amount} via ${method} has been received successfully.`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json(newPayment);
  });

  // ==========================================
  // NOTIFICATION APIs
  // ==========================================

  app.get('/api/notifications', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    res.json(db.getNotifications().filter(n => n.userId === req.user!.id));
  });

  app.post('/api/notifications/read', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    db.markNotificationsRead(req.user!.id);
    res.json({ message: 'Notifications marked as read' });
  });

  // ==========================================
  // SUPPORT TICKETS APIs
  // ==========================================

  app.get('/api/support-tickets', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    if (req.user!.role === 'admin') {
      res.json(db.getSupportTickets());
    } else {
      res.json(db.getSupportTickets().filter(t => t.customerId === req.user!.id));
    }
  });

  app.post('/api/support-tickets', authenticateToken, requireRole(['customer']), (req: AuthenticatedRequest, res: Response) => {
    const { subject, message } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ error: 'Subject and message are required' });
    }

    const ticketId = `t-${Date.now()}`;
    const newTicket: SupportTicket = {
      id: ticketId,
      customerId: req.user!.id,
      subject,
      message,
      status: 'Open',
      createdAt: new Date().toISOString(),
      replies: [
        {
          sender: 'customer',
          message: message,
          timestamp: new Date().toISOString(),
        }
      ],
    };

    db.addSupportTicket(newTicket);

    res.status(201).json(newTicket);
  });

  app.post('/api/support-tickets/:id/replies', authenticateToken, (req: AuthenticatedRequest, res: Response) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Reply message is required' });

    const role = req.user!.role;
    const updated = db.updateSupportTicket(
      req.params.id,
      {
        sender: role === 'admin' ? 'admin' : 'customer',
        message,
        timestamp: new Date().toISOString(),
      },
      role === 'admin' ? 'In Progress' : 'Open'
    );

    if (!updated) return res.status(404).json({ error: 'Support ticket not found' });
    res.json(updated);
  });

  // ==========================================
  // ADMIN & ANALYTICS APIs
  // ==========================================

  // Admin dashboard metrics
  app.get('/api/analytics', authenticateToken, requireRole(['admin']), (req: AuthenticatedRequest, res: Response) => {
    const shipments = db.getShipments();
    const payments = db.getPayments();
    const vehicles = db.getVehicles();
    const users = db.getUsers();

    // 1. Core counters
    const totalShipments = shipments.length;
    const activeShipments = shipments.filter(s => s.status !== 'Delivered' && s.status !== 'Cancelled').length;
    const completedShipments = shipments.filter(s => s.status === 'Delivered').length;
    const cancelledShipments = shipments.filter(s => s.status === 'Cancelled').length;

    const totalRevenue = payments.reduce((acc, p) => acc + p.amount, 0);

    // 2. Shipment distribution
    const statusCounts = {
      Pending: shipments.filter(s => s.status === 'Pending').length,
      Confirmed: shipments.filter(s => s.status === 'Confirmed').length,
      'Picked Up': shipments.filter(s => s.status === 'Picked Up').length,
      'In Warehouse': shipments.filter(s => s.status === 'In Warehouse').length,
      Dispatched: shipments.filter(s => s.status === 'Dispatched').length,
      'In Transit': shipments.filter(s => s.status === 'In Transit').length,
      'Out For Delivery': shipments.filter(s => s.status === 'Out For Delivery').length,
      Delivered: completedShipments,
      Cancelled: cancelledShipments,
    };

    // 3. Vehicle distribution
    const totalVehicles = vehicles.length;
    const activeVehicles = vehicles.filter(v => v.assignedDriverId !== undefined).length;
    const availableVehicles = vehicles.filter(v => v.availability).length;

    // 4. Users counts
    const customerCount = users.filter(u => u.role === 'customer').length;
    const driverCount = users.filter(u => u.role === 'driver').length;

    // 5. Recent timeline revenue & shipment growth (mockup charts data)
    const revenueOverTime = [
      { date: 'Mon', revenue: 450 },
      { date: 'Tue', revenue: 850 },
      { date: 'Wed', revenue: 1100 },
      { date: 'Thu', revenue: 950 },
      { date: 'Fri', revenue: 1550 },
      { date: 'Sat', revenue: 850 },
      { date: 'Sun', revenue: totalRevenue },
    ];

    res.json({
      totalShipments,
      activeShipments,
      completedShipments,
      cancelledShipments,
      totalRevenue,
      statusCounts,
      vehicleStats: {
        totalVehicles,
        activeVehicles,
        availableVehicles,
      },
      userStats: {
        customerCount,
        driverCount,
      },
      revenueOverTime,
    });
  });

  // Admin APIs to manage Users
  app.get('/api/admin/users', authenticateToken, requireRole(['admin']), (req: AuthenticatedRequest, res: Response) => {
    res.json(db.getUsers());
  });

  // Admin API to assign a driver to a shipment
  app.put('/api/admin/shipments/:id/assign', authenticateToken, requireRole(['admin']), (req: AuthenticatedRequest, res: Response) => {
    const { driverId } = req.body;
    if (!driverId) return res.status(400).json({ error: 'Driver ID is required' });

    const driver = db.getUsers().find(u => u.id === driverId && u.role === 'driver');
    if (!driver) return res.status(404).json({ error: 'Driver not found' });

    const shipment = db.getShipments().find(s => s.id === req.params.id);
    if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

    // Update shipment with driver assignment and advance to Confirmed status
    const timelineEntry: TimelineUpdate = {
      status: 'Confirmed',
      location: shipment.pickupAddress,
      description: `Driver ${driver.name} assigned to shipment order.`,
      timestamp: new Date().toISOString(),
    };

    const updatedShipment = db.updateShipment(shipment.id, {
      driverId,
      status: 'Confirmed',
      timeline: [...shipment.timeline, timelineEntry],
    });

    // Notify Driver
    db.addNotification({
      id: `n-${Date.now()}`,
      userId: driverId,
      title: 'New Delivery Assigned',
      message: `You have been assigned shipment ${shipment.trackingNumber} to pick up.`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    // Notify Customer
    db.addNotification({
      id: `n-${Date.now()}`,
      userId: shipment.customerId,
      title: 'Driver Assigned',
      message: `Driver ${driver.name} has been assigned to transport your order ${shipment.trackingNumber}.`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    res.json(updatedShipment);
  });

  // ==========================================
  // VITE DEV & PRODUCTION SERVING
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LogiTrack Pro Server booted on http://localhost:${PORT}`);
  });
}

startServer();
