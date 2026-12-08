import type { EventItem } from "@/lib/eventsData";

export type AppRole = "SUPER_ADMIN" | "ADMIN" | "ORGANIZER" | "STAFF" | "USER";

export type PlatformUser = {
  id: string;
  name: string;
  email: string;
  role: AppRole;
  status: "active" | "suspended";
  joinedAt: string;
  lastActive: string;
};

export type PlatformInvite = {
  id: string;
  email: string;
  role: AppRole;
  token: string;
  status: "pending" | "accepted" | "cancelled";
  expiresAt: string;
  sentAt: string;
};

export type PlatformEvent = EventItem & {
  status: "published" | "pending" | "rejected" | "cancelled";
  eventDate: string;
  capacity: number;
  reason: string;
  submittedAt: string;
};

export type OrderStatus = "pending" | "paid" | "cancelled" | "expired";

export type PlatformOrder = {
  id: string;
  eventId: string;
  tier: string;
  qty: number;
  seats?: string[];
  unitPrice: number;
  fee: number;
  discount: number;
  promoCode?: string;
  total: number;
  name: string;
  email: string;
  method: string;
  paymentUrl?: string;
  snapToken?: string;
  midtransOrderId?: string;
  paymentAttempt?: number;
  status: OrderStatus;
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
};

export type PlatformTicket = {
  id: string;
  orderId: string;
  eventId: string;
  code: string;
  holder: string;
  tier: string;
  seatLabel?: string;
  usedAt: string | null;
};

export type PlatformNotification = {
  id: string;
  title: string;
  body: string;
  category: "order" | "event" | "account";
  href: string;
  read: boolean;
  createdAt: string;
};

export type AuditLog = {
  id: string;
  actor: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
};

export type SupportMessage = {
  id: string;
  author: "user" | "admin";
  text: string;
  createdAt: string;
};

export type SupportTicket = {
  id: string;
  subject: string;
  category: string;
  orderId: string;
  status: "open" | "in_progress" | "resolved";
  createdAt: string;
  messages: SupportMessage[];
};

export type DeviceSession = {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current: boolean;
  revoked: boolean;
};

export type PlatformData = {
  users: PlatformUser[];
  invites: PlatformInvite[];
  events: PlatformEvent[];
  orders: PlatformOrder[];
  tickets: PlatformTicket[];
  notifications: PlatformNotification[];
  logs: AuditLog[];
  support: SupportTicket[];
  sessions: DeviceSession[];
};

export type CreateEventInput = {
  title: string;
  artist: string;
  genre: string;
  city: string;
  venue: string;
  address: string;
  eventDate: string;
  capacity: number;
  priceFrom: number;
  blurb: string;
  promoter: string;
  publishDirectly?: boolean;
};

export type CreateOrderInput = {
  eventId: string;
  tier: string;
  qty: number;
  seats?: string[];
  name: string;
  email: string;
  method: string;
  promoCode?: string;
  instantPay?: boolean;
};

export type PlatformActions = {
  resetData: () => void;
  setUserStatus: (id: string, reason: string) => void;
  setUserRole: (id: string, role: AppRole) => void;
  invite: (email: string, role: AppRole, actor: AppRole) => string;
  resendInvite: (id: string) => void;
  cancelInvite: (id: string) => void;
  acceptInvite: (token: string, name: string) => void;
  createEvent: (input: CreateEventInput) => string;
  decideEvent: (id: string, approve: boolean, reason: string) => void;
  updateEvent: (id: string, date: string, venue: string) => void;
  cancelEvent: (id: string, reason: string) => void;
  createOrder: (input: CreateOrderInput) => string;
  updateOrderPayment: (
    id: string,
    patch: {
      method?: string;
      paymentUrl?: string;
      snapToken?: string;
      midtransOrderId?: string;
      paymentAttempt?: number;
    },
  ) => void;
  payOrder: (id: string) => void;
  cancelOrder: (id: string) => void;
  scanTicket: (code: string, eventId: string, actor?: string) => string;
  markRead: (id?: string) => void;
  createSupport: (
    subject: string,
    category: string,
    orderId: string,
    message: string,
    actor?: string,
  ) => string;
  replySupport: (
    id: string,
    text: string,
    author: "admin" | "user",
    actorName?: string,
  ) => void;
  setSupportStatus: (id: string, status: SupportTicket["status"]) => void;
  revokeSession: (id?: string) => void;
};

export type PlatformStore = PlatformData & PlatformActions;
export type StoreSet = (
  partial: Partial<PlatformData> | ((state: PlatformData) => Partial<PlatformData>),
) => void;
export type StoreGet = () => PlatformData;
