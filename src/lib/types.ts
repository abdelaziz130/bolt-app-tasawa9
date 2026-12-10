export type UserRole = 'customer' | 'merchant' | 'super_admin';
export type KycStatus = 'unsubmitted' | 'pending' | 'approved' | 'rejected';
export type OrderStatus = 'pending' | 'approved' | 'rejected' | 'delivered' | 'cancelled';
export type DisputeStatus = 'none' | 'open' | 'frozen' | 'resolved' | 'refunded';
export type DeliveryType = 'home' | 'desk';

export interface Profile {
  id: string;
  email: string | null;
  phone: string;
  full_name: string;
  date_of_birth: string | null;
  national_id_number: string | null;
  role: UserRole;
  kyc_status: KycStatus;
  id_card_front_url: string | null;
  id_card_back_url: string | null;
  selfie_url: string | null;
  kyc_rejection_reason: string | null;
  is_suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface Store {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  cover_url: string | null;
  return_policy: string | null;
  wilaya: string;
  commune: string;
  is_active: boolean;
  theme_color: string;
  created_at: string;
  updated_at: string;
  owner?: Profile;
}

export type KycMode = 'mandatory' | 'optional' | 'disabled';

export interface PlatformSettings {
  id: string;
  whatsapp_number: string;
  contact_email: string;
  platform_name: string;
  is_kyc_required: boolean;
  kyc_mode: KycMode;
  default_theme: string;
  admin_theme: string;
  commission_percentage: number;
}

export interface Complaint {
  id: string;
  complainant_id: string | null;
  store_id: string | null;
  subject: string;
  description: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  created_at: string;
  store?: Store;
}

export interface Category {
  id: string;
  store_id: string | null;
  name: string;
  image_url: string | null;
  created_at: string;
}

export interface Product {
  id: string;
  store_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  price: number;
  stock: number;
  images: string[];
  is_free_shipping: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  store?: Store;
  category?: Category;
}

export interface Order {
  id: string;
  store_id: string;
  customer_name: string;
  customer_phone: string;
  wilaya: string;
  commune: string;
  address: string | null;
  total_amount: number;
  delivery_fee: number;
  delivery_type: DeliveryType;
  status: OrderStatus;
  notes: string | null;
  created_at: string;
  is_disputed: boolean;
  dispute_reason: string | null;
  dispute_status: DisputeStatus;
  dispute_resolution: string | null;
  items?: OrderItem[];
  store?: Store;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_title: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface Reel {
  id: string;
  uploader_id: string;
  video_url: string;
  caption: string | null;
  product_id: string | null;
  created_at: string;
  product?: Product | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type AnnouncementAudience = 'all' | 'merchants' | 'customers';

export interface Announcement {
  id: string;
  message: string;
  target_audience: AnnouncementAudience;
  is_active: boolean;
  target_user_id: string | null;
  created_at: string;
}

export type AdPlacement = 'home' | 'reels' | 'both';

export interface Ad {
  id: string;
  title: string;
  image_url: string;
  target_url: string;
  placement: AdPlacement;
  is_active: boolean;
  created_at: string;
}
