import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Path to JSON file database
const DB_FILE = path.join(process.cwd(), 'server', 'db.json');

// Interface Definitions
export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'customer' | 'driver';
  name: string;
  phone: string;
  createdAt: string;
}

export interface CustomerProfile {
  userId: string;
  companyName?: string;
  address?: string;
  balance: number;
}

export interface DriverProfile {
  userId: string;
  vehicleId?: string;
  status: 'available' | 'on_delivery' | 'offline';
  licenseNumber: string;
  rating: number;
}

export interface TimelineUpdate {
  status: string;
  location: string;
  description: string;
  timestamp: string;
}

export interface Shipment {
  id: string;
  trackingNumber: string;
  customerId: string;
  pickupAddress: string;
  destinationAddress: string;
  packageType: string;
  packageWeight: number; // in kg
  dimensions: string; // e.g., "50x50x50 cm"
  deliveryType: 'standard' | 'express' | 'same-day';
  insuranceOption: boolean;
  pickupDate: string;
  deliveryDate: string;
  specialInstructions?: string;
  shippingCost: number;
  status: 'Pending' | 'Confirmed' | 'Picked Up' | 'In Warehouse' | 'Dispatched' | 'In Transit' | 'Out For Delivery' | 'Delivered' | 'Cancelled';
  driverId?: string;
  paymentStatus: 'Pending' | 'Paid';
  paymentMethod?: string;
  currentLocation: string;
  estimatedDelivery: string;
  signature?: string; // Base64 signature for proof of delivery
  proofImage?: string; // Image placeholder URL or Base64
  createdAt: string;
  timeline: TimelineUpdate[];
}

export interface Vehicle {
  id: string;
  vehicleNumber: string;
  vehicleType: 'Truck' | 'Mini Truck' | 'Van' | 'Bike' | 'Container';
  capacity: number; // in kg
  availability: boolean;
  assignedDriverId?: string;
}

export interface Payment {
  id: string;
  shipmentId: string;
  customerId: string;
  amount: number;
  method: 'Cash' | 'UPI' | 'Credit Card' | 'Debit Card' | 'Net Banking';
  status: 'Pending' | 'Completed' | 'Failed';
  date: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  shipmentId: string;
  customerId: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  status: 'Paid' | 'Unpaid' | 'Overdue';
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  customerId: string;
  subject: string;
  message: string;
  status: 'Open' | 'In Progress' | 'Closed';
  createdAt: string;
  replies: {
    sender: 'customer' | 'admin';
    message: string;
    timestamp: string;
  }[];
}

interface DBStructure {
  users: User[];
  customers: CustomerProfile[];
  drivers: DriverProfile[];
  shipments: Shipment[];
  vehicles: Vehicle[];
  payments: Payment[];
  invoices: Invoice[];
  notifications: Notification[];
  supportTickets: SupportTicket[];
}

// Token security config
const SECRET = process.env.JWT_SECRET || 'logitrack_super_secret_key_2026';

class LocalDatabase {
  private data: DBStructure = {
    users: [],
    customers: [],
    drivers: [],
    shipments: [],
    vehicles: [],
    payments: [],
    invoices: [],
    notifications: [],
    supportTickets: [],
  };

  constructor() {
    this.init();
  }

  private init() {
    // Ensure dir exists
    const dir = path.dirname(DB_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
      } catch (err) {
        console.error('Failed to read db.json, generating default data...', err);
        this.seed();
      }
    } else {
      this.seed();
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write to db.json', err);
    }
  }

  // Cryptographic Helpers
  public hashPassword(password: string): string {
    return crypto.createHmac('sha256', SECRET).update(password).digest('hex');
  }

  public generateToken(user: { id: string; email: string; role: string; name: string }): string {
    const payload = JSON.stringify({
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours expiry
    });
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const encodedPayload = Buffer.from(payload).toString('base64url');
    const signature = crypto
      .createHmac('sha256', SECRET)
      .update(`${header}.${encodedPayload}`)
      .digest('base64url');
    return `${header}.${encodedPayload}.${signature}`;
  }

  public verifyToken(token: string): { id: string; email: string; role: 'admin' | 'customer' | 'driver'; name: string } | null {
    try {
      if (!token) return null;
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const [header, payload, signature] = parts;
      const expectedSig = crypto
        .createHmac('sha256', SECRET)
        .update(`${header}.${payload}`)
        .digest('base64url');
      if (signature !== expectedSig) return null;

      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
      if (decoded.exp < Date.now()) {
        return null; // Expired
      }
      return decoded;
    } catch {
      return null;
    }
  }

  public generateTrackingNumber(): string {
    const prefix = 'LTP';
    const rand = Math.floor(100000 + Math.random() * 900000);
    return `${prefix}${rand}`;
  }

  // Database Seed
  private seed() {
    const adminPass = this.hashPassword('admin123');
    const custPass = this.hashPassword('customer123');
    const driverPass1 = this.hashPassword('driver123');
    const driverPass2 = this.hashPassword('driver123');

    // Users
    const uAdmin: User = {
      id: 'u-admin',
      email: 'admin@logitrack.com',
      passwordHash: adminPass,
      role: 'admin',
      name: 'Sarah Jenkins (Admin)',
      phone: '+1 (555) 019-2831',
      createdAt: new Date().toISOString(),
    };

    const uCust: User = {
      id: 'u-cust',
      email: 'customer@logitrack.com',
      passwordHash: custPass,
      role: 'customer',
      name: 'Global Trade Corp',
      phone: '+1 (555) 014-9844',
      createdAt: new Date().toISOString(),
    };

    const uDriver1: User = {
      id: 'u-driver1',
      email: 'driver1@logitrack.com',
      passwordHash: driverPass1,
      role: 'driver',
      name: 'John Martinez',
      phone: '+1 (555) 016-1122',
      createdAt: new Date().toISOString(),
    };

    const uDriver2: User = {
      id: 'u-driver2',
      email: 'driver2@logitrack.com',
      passwordHash: driverPass2,
      role: 'driver',
      name: 'Alex Mercer',
      phone: '+1 (555) 018-4499',
      createdAt: new Date().toISOString(),
    };

    this.data.users = [uAdmin, uCust, uDriver1, uDriver2];

    // Customer Profiles
    this.data.customers = [
      {
        userId: 'u-cust',
        companyName: 'Global Trade Corporation Ltd.',
        address: '742 Evergreen Terrace, Springfield',
        balance: 1250.75,
      },
    ];

    // Vehicles
    const veh1: Vehicle = {
      id: 'v-1',
      vehicleNumber: 'TX-892A-LTP',
      vehicleType: 'Container',
      capacity: 15000,
      availability: false,
      assignedDriverId: 'u-driver1',
    };

    const veh2: Vehicle = {
      id: 'v-2',
      vehicleNumber: 'CA-104K-LTP',
      vehicleType: 'Truck',
      capacity: 5000,
      availability: false,
      assignedDriverId: 'u-driver2',
    };

    const veh3: Vehicle = {
      id: 'v-3',
      vehicleNumber: 'NY-448F-LTP',
      vehicleType: 'Van',
      capacity: 1500,
      availability: true,
    };

    const veh4: Vehicle = {
      id: 'v-4',
      vehicleNumber: 'FL-202P-LTP',
      vehicleType: 'Bike',
      capacity: 100,
      availability: true,
    };

    this.data.vehicles = [veh1, veh2, veh3, veh4];

    // Driver Profiles
    this.data.drivers = [
      {
        userId: 'u-driver1',
        vehicleId: 'v-1',
        status: 'on_delivery',
        licenseNumber: 'DL-TX8492049',
        rating: 4.9,
      },
      {
        userId: 'u-driver2',
        vehicleId: 'v-2',
        status: 'available',
        licenseNumber: 'DL-CA9204812',
        rating: 4.7,
      },
    ];

    // Shipments
    const track1 = 'LTP102948';
    const track2 = 'LTP481203';

    const s1: Shipment = {
      id: 's-1',
      trackingNumber: track1,
      customerId: 'u-cust',
      pickupAddress: 'LogiTrack Warehouse A, Houston, TX',
      destinationAddress: 'Retail Hub Inc, Dallas, TX',
      packageType: 'Industrial Electronics',
      packageWeight: 450,
      dimensions: '120x80x100 cm',
      deliveryType: 'express',
      insuranceOption: true,
      pickupDate: '2026-07-10',
      deliveryDate: '2026-07-15',
      specialInstructions: 'Handle with extreme care. Keep dry.',
      shippingCost: 850.0,
      status: 'In Transit',
      driverId: 'u-driver1',
      paymentStatus: 'Paid',
      paymentMethod: 'Credit Card',
      currentLocation: 'Interstate 45 North near Madisonville',
      estimatedDelivery: '2026-07-15T15:30:00Z',
      createdAt: '2026-07-10T09:00:00Z',
      timeline: [
        {
          status: 'Pending',
          location: 'Global Trade Corp, Houston',
          description: 'Shipment booking completed online.',
          timestamp: '2026-07-10T09:15:00Z',
        },
        {
          status: 'Confirmed',
          location: 'LogiTrack Hub, Houston',
          description: 'Shipment order processed and scheduled.',
          timestamp: '2026-07-10T11:00:00Z',
        },
        {
          status: 'Picked Up',
          location: 'Global Trade Corp, Houston',
          description: 'Shipment successfully picked up by driver John Martinez.',
          timestamp: '2026-07-11T14:30:00Z',
        },
        {
          status: 'In Warehouse',
          location: 'Warehouse A, Houston, TX',
          description: 'Cargo scanned and prepared for container transit.',
          timestamp: '2026-07-12T08:00:00Z',
        },
        {
          status: 'Dispatched',
          location: 'Warehouse A, Houston, TX',
          description: 'Dispatched for long-haul truck transport.',
          timestamp: '2026-07-13T06:00:00Z',
        },
        {
          status: 'In Transit',
          location: 'Madisonville, TX',
          description: 'In transit along Interstate 45.',
          timestamp: '2026-07-13T18:00:00Z',
        },
      ],
    };

    const s2: Shipment = {
      id: 's-2',
      trackingNumber: track2,
      customerId: 'u-cust',
      pickupAddress: 'LogiTrack Terminal 4, Los Angeles, CA',
      destinationAddress: 'Tech Solutions Depot, San Jose, CA',
      packageType: 'High-Value Optical Sensors',
      packageWeight: 25,
      dimensions: '40x40x30 cm',
      deliveryType: 'same-day',
      insuranceOption: true,
      pickupDate: '2026-07-13',
      deliveryDate: '2026-07-14',
      specialInstructions: 'Requires climate-controlled delivery.',
      shippingCost: 350.0,
      status: 'Confirmed',
      driverId: 'u-driver2',
      paymentStatus: 'Pending',
      currentLocation: 'Vite Terminal LAX',
      estimatedDelivery: '2026-07-14T17:00:00Z',
      createdAt: '2026-07-13T10:00:00Z',
      timeline: [
        {
          status: 'Pending',
          location: 'LAX Hub',
          description: 'Booking approved. Auto-assigned driver Alex Mercer.',
          timestamp: '2026-07-13T10:15:00Z',
        },
        {
          status: 'Confirmed',
          location: 'Vite Terminal LAX',
          description: 'Cargo certified for safety compliance and routing.',
          timestamp: '2026-07-13T11:00:00Z',
        },
      ],
    };

    this.data.shipments = [s1, s2];

    // Payments
    this.data.payments = [
      {
        id: 'p-1',
        shipmentId: 's-1',
        customerId: 'u-cust',
        amount: 850.0,
        method: 'Credit Card',
        status: 'Completed',
        date: '2026-07-10T09:20:00Z',
      },
    ];

    // Invoices
    this.data.invoices = [
      {
        id: 'inv-1',
        invoiceNumber: 'INV-2026-001',
        shipmentId: 's-1',
        customerId: 'u-cust',
        amount: 850.0,
        issueDate: '2026-07-10',
        dueDate: '2026-07-20',
        status: 'Paid',
      },
      {
        id: 'inv-2',
        invoiceNumber: 'INV-2026-002',
        shipmentId: 's-2',
        customerId: 'u-cust',
        amount: 350.0,
        issueDate: '2026-07-13',
        dueDate: '2026-07-23',
        status: 'Unpaid',
      },
    ];

    // Notifications
    this.data.notifications = [
      {
        id: 'n-1',
        userId: 'u-cust',
        title: 'Shipment LTP102948 Dispatched',
        message: 'Your shipment is now in transit with driver John Martinez.',
        read: false,
        createdAt: '2026-07-13T06:05:00Z',
      },
      {
        id: 'n-2',
        userId: 'u-cust',
        title: 'Booking Confirmed LTP481203',
        message: 'Your express booking has been successfully confirmed.',
        read: false,
        createdAt: '2026-07-13T11:05:00Z',
      },
    ];

    // Support Tickets
    this.data.supportTickets = [
      {
        id: 't-1',
        customerId: 'u-cust',
        subject: 'Climate Control Verification',
        message: 'Hi, can you confirm if Shipment LTP481203 is loaded into a climate-controlled vehicle?',
        status: 'In Progress',
        createdAt: '2026-07-13T12:00:00Z',
        replies: [
          {
            sender: 'customer',
            message: 'Hi, can you confirm if Shipment LTP481203 is loaded into a climate-controlled vehicle?',
            timestamp: '2026-07-13T12:00:00Z',
          },
          {
            sender: 'admin',
            message: 'Hello! Yes, driver Alex Mercer is operating Truck CA-104K-LTP which features automated cooling controls. Your optical sensors are in safe conditions.',
            timestamp: '2026-07-13T13:30:00Z',
          },
        ],
      },
    ];

    this.save();
    console.log('Seed data successfully persisted to db.json');
  }

  // API Accessors & Mutators
  public getUsers() { return this.data.users; }
  public getCustomers() { return this.data.customers; }
  public getDrivers() { return this.data.drivers; }
  public getShipments() { return this.data.shipments; }
  public getVehicles() { return this.data.vehicles; }
  public getPayments() { return this.data.payments; }
  public getInvoices() { return this.data.invoices; }
  public getNotifications() { return this.data.notifications; }
  public getSupportTickets() { return this.data.supportTickets; }

  // CRUD & operations
  public addUser(user: User) {
    this.data.users.push(user);
    this.save();
  }

  public addCustomer(profile: CustomerProfile) {
    this.data.customers.push(profile);
    this.save();
  }

  public addDriver(profile: DriverProfile) {
    this.data.drivers.push(profile);
    this.save();
  }

  public addShipment(shipment: Shipment) {
    this.data.shipments.push(shipment);
    this.save();
  }

  public updateShipment(id: string, updates: Partial<Shipment>) {
    const idx = this.data.shipments.findIndex(s => s.id === id);
    if (idx !== -1) {
      this.data.shipments[idx] = { ...this.data.shipments[idx], ...updates };
      this.save();
      return this.data.shipments[idx];
    }
    return null;
  }

  public addVehicle(vehicle: Vehicle) {
    this.data.vehicles.push(vehicle);
    this.save();
  }

  public updateVehicle(id: string, updates: Partial<Vehicle>) {
    const idx = this.data.vehicles.findIndex(v => v.id === id);
    if (idx !== -1) {
      this.data.vehicles[idx] = { ...this.data.vehicles[idx], ...updates };
      this.save();
      return this.data.vehicles[idx];
    }
    return null;
  }

  public addPayment(payment: Payment) {
    this.data.payments.push(payment);
    // Find associated shipment and update its paymentStatus
    const idx = this.data.shipments.findIndex(s => s.id === payment.shipmentId);
    if (idx !== -1) {
      this.data.shipments[idx].paymentStatus = payment.status === 'Completed' ? 'Paid' : 'Pending';
      this.data.shipments[idx].paymentMethod = payment.method;
    }
    this.save();
  }

  public addInvoice(invoice: Invoice) {
    this.data.invoices.push(invoice);
    this.save();
  }

  public updateInvoice(id: string, updates: Partial<Invoice>) {
    const idx = this.data.invoices.findIndex(inv => inv.id === id);
    if (idx !== -1) {
      this.data.invoices[idx] = { ...this.data.invoices[idx], ...updates };
      this.save();
      return this.data.invoices[idx];
    }
    return null;
  }

  public addNotification(notification: Notification) {
    this.data.notifications.push(notification);
    this.save();
  }

  public markNotificationsRead(userId: string) {
    this.data.notifications.forEach(n => {
      if (n.userId === userId) {
        n.read = true;
      }
    });
    this.save();
  }

  public addSupportTicket(ticket: SupportTicket) {
    this.data.supportTickets.push(ticket);
    this.save();
  }

  public updateSupportTicket(id: string, reply: { sender: 'customer' | 'admin'; message: string; timestamp: string }, status?: 'Open' | 'In Progress' | 'Closed') {
    const idx = this.data.supportTickets.findIndex(t => t.id === id);
    if (idx !== -1) {
      this.data.supportTickets[idx].replies.push(reply);
      if (status) {
        this.data.supportTickets[idx].status = status;
      }
      this.save();
      return this.data.supportTickets[idx];
    }
    return null;
  }
}

export const db = new LocalDatabase();
