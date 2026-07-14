export interface User {
  id: string;
  email: string;
  role: 'admin' | 'customer' | 'driver';
  name: string;
  phone: string;
  profile?: {
    companyName?: string;
    address?: string;
    balance?: number;
    vehicleId?: string;
    status?: 'available' | 'on_delivery' | 'offline';
    licenseNumber?: string;
    rating?: number;
  };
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
  packageWeight: number;
  dimensions: string;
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
  signature?: string;
  proofImage?: string;
  createdAt: string;
  timeline: TimelineUpdate[];
}

export interface Vehicle {
  id: string;
  vehicleNumber: string;
  vehicleType: 'Truck' | 'Mini Truck' | 'Van' | 'Bike' | 'Container';
  capacity: number;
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
