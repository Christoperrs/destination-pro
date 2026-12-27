export type UserRole = "visitor" | "resident" | "admin";

export interface User {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  address: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export type AttractionCategory = "natural" | "cultural" | "historical" | "recreational";

export interface Attraction {
  id: number;
  slug: string;
  name: string;
  description: string;
  highlights: string[];
  image: string;
  gallery: string[];
  category: AttractionCategory;
  lat: number;
  lng: number;
  openingHours: string;
  entryFee: number;
  guideFee: number;
  maxDailyVisitors: number;
  featured: boolean;
  isActive: boolean;
  ratingAvg: number;
  reviewCount: number;
  createdAt: string;
}

export type TourBookingStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "refunded" | "not_required" | "pending" | "failed";

export interface TourBooking {
  id: number;
  bookingRef: string;
  attractionId: number;
  attractionName?: string;
  userId: number | null;
  visitorName: string;
  visitorEmail: string;
  visitorPhone: string | null;
  visitDate: string;
  timeSlot: "morning" | "afternoon";
  visitorsCount: number;
  includeGuide: boolean;
  specialNotes: string | null;
  totalAmount: number;
  status: TourBookingStatus;
  paymentStatus: "unpaid" | "paid" | "refunded";
  paymentMethod: string | null;
  paidAt: string | null;
  adminNotes: string | null;
  createdAt: string;
}

export type EventCategory = "cultural" | "community" | "religious" | "recreational";

export interface VillageEvent {
  id: number;
  slug: string;
  title: string;
  description: string;
  eventDate: string;
  timeRange: string;
  location: string;
  lat: number | null;
  lng: number | null;
  image: string;
  category: EventCategory;
  capacity: number;
  registeredCount: number;
  ticketPrice: number;
  organizer: string;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface EventRsvp {
  id: number;
  rsvpRef: string;
  eventId: number;
  eventTitle?: string;
  eventDate?: string;
  eventTime?: string;
  eventLocation?: string;
  userId: number | null;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string | null;
  ticketsCount: number;
  totalAmount: number;
  notes: string | null;
  status: "confirmed" | "cancelled" | "attended";
  createdAt: string;
}

export type DirectoryCategory = "business" | "farm" | "artisan" | "resident";
export type ApprovalStatus = "approved" | "pending" | "rejected";

export interface DirectoryListing {
  id: number;
  slug: string;
  name: string;
  category: DirectoryCategory;
  description: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  website: string | null;
  openingHours: string | null;
  image: string;
  products: string[];
  lat: number | null;
  lng: number | null;
  ownerUserId: number | null;
  approvalStatus: ApprovalStatus;
  isFeatured: boolean;
  createdAt: string;
}

export interface DirectoryInquiry {
  id: number;
  inquiryRef: string;
  listingId: number;
  listingName?: string;
  userId: number | null;
  senderName: string;
  senderEmail: string;
  senderPhone: string | null;
  subject: string;
  message: string;
  preferredDate: string | null;
  status: "new" | "replied" | "closed";
  adminReply: string | null;
  createdAt: string;
}

export type NewsCategory = "announcement" | "update" | "emergency" | "general";

export interface NewsArticle {
  id: number;
  slug: string;
  title: string;
  summary: string;
  content: string;
  publishedDate: string;
  category: NewsCategory;
  image: string | null;
  authorName: string;
  isActiveAlert: boolean;
  isPublished: boolean;
  createdAt: string;
}

export type ServiceType =
  | "id_application"
  | "business_registration"
  | "hall_booking"
  | "report_issue"
  | "tourist_info";

export type ServiceStatus =
  | "submitted"
  | "in_review"
  | "approved"
  | "in_progress"
  | "completed"
  | "rejected"
  | "cancelled";

export interface ServiceRequest {
  id: number;
  ticketRef: string;
  serviceType: ServiceType;
  userId: number | null;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string | null;
  subject: string;
  details: Record<string, unknown>;
  bookingDate: string | null;
  bookingSlot: string | null;
  feeAmount: number;
  paymentStatus: "not_required" | "unpaid" | "paid";
  priority: "low" | "normal" | "high" | "urgent";
  status: ServiceStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export type UtilityType = "electricity" | "water" | "sanitation" | "village_levy";
export type PaymentMethod = "bank_transfer" | "qris" | "credit_card" | "e_wallet";

export interface UtilityPayment {
  id: number;
  receiptRef: string;
  userId: number | null;
  accountNumber: string;
  payerName: string;
  payerEmail: string;
  payerPhone: string | null;
  utilityType: UtilityType;
  billingPeriod: string;
  amount: number;
  adminFee: number;
  totalPaid: number;
  paymentMethod: PaymentMethod;
  status: "paid" | "pending" | "failed" | "refunded";
  paidAt: string | null;
  createdAt: string;
}

export interface Review {
  id: number;
  attractionId: number | null;
  attractionName?: string | null;
  userId: number | null;
  authorName: string;
  authorLocation: string | null;
  authorAvatar: string | null;
  rating: number;
  comment: string;
  isFeaturedTestimonial: boolean;
  isApproved: boolean;
  createdAt: string;
}

export type GalleryCategory = "landscape" | "culture" | "heritage" | "community" | "wildlife";

export interface GalleryPhoto {
  id: number;
  title: string;
  caption: string | null;
  imageUrl: string;
  category: GalleryCategory;
  photographerName: string;
  photographerEmail: string | null;
  userId: number | null;
  likesCount: number;
  isApproved: boolean;
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: number;
  email: string;
  name: string | null;
  status: "active" | "unsubscribed";
  subscribedAt: string;
  unsubscribedAt: string | null;
}

export type VillageSettings = Record<string, string>;

export interface TrackResult {
  kind: "tour_booking" | "event_rsvp" | "service_request" | "utility_payment" | "directory_inquiry";
  reference: string;
  title: string;
  subtitle: string;
  status: string;
  paymentStatus?: string;
  amount?: number;
  date?: string | null;
  slot?: string | null;
  applicantName: string;
  notes?: string | null;
  details?: Record<string, unknown>;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminStats {
  totalUsers: number;
  totalAttractions: number;
  totalEvents: number;
  totalDirectory: number;
  pendingDirectory: number;
  pendingReviews: number;
  pendingPhotos: number;
  openServices: number;
  openInquiries: number;
  newsletterCount: number;
  totalTourBookings: number;
  totalEventRsvps: number;
  tourRevenue: number;
  eventRevenue: number;
  utilityRevenue: number;
  hallRevenue: number;
  totalRevenue: number;
  recentBookings: TourBooking[];
  recentServices: ServiceRequest[];
  recentPayments: UtilityPayment[];
}
