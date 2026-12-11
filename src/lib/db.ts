import { supabase } from '@/lib/supabase';
import type { Product, Store, Category, Order, OrderItem, Profile, KycStatus, PlatformSettings, Complaint, Reel, Announcement, Ad } from '@/lib/types';

// ============= STORES =============
export async function getStores(): Promise<Store[]> {
  const { data, error } = await supabase
    .from('stores')
    .select('*, owner:profiles(*)')
    .eq('is_active', true)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as Store[];
}

export async function getStoreVerified(storeId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_store_verified', { p_store_id: storeId });
  if (error) return false;
  return data === true;
}

export async function getStoreBySlug(slug: string): Promise<Store | null> {
  const { data, error } = await supabase
    .from('stores')
    .select('*, owner:profiles(*)')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as Store | null;
}

export async function getStoreByOwner(ownerId: string): Promise<Store | null> {
  const { data, error } = await supabase
    .from('stores')
    .select('*')
    .eq('owner_id', ownerId)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as Store | null;
}

export async function getStoreById(id: string): Promise<Store | null> {
  const { data, error } = await supabase
    .from('stores')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as Store | null;
}

export async function createStore(data: {
  owner_id: string; name: string; slug: string; description?: string;
  logo_url?: string; wilaya: string; commune: string; theme_color?: string;
}): Promise<Store> {
  const { data: store, error } = await supabase.from('stores').insert(data).select().single();
  if (error) throw error;
  return store as unknown as Store;
}

export async function updateStore(id: string, data: Partial<Store>): Promise<void> {
  const { error } = await supabase.from('stores').update(data).eq('id', id);
  if (error) throw error;
}

export async function getAllStores(): Promise<Store[]> {
  const { data, error } = await supabase
    .from('stores')
    .select('*, owner:profiles(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as Store[];
}

// ============= CATEGORIES =============
export async function getCategories(storeId?: string): Promise<Category[]> {
  let query = supabase.from('categories').select('*').order('name');
  if (storeId) query = query.eq('store_id', storeId);
  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as unknown as Category[];
}

export async function createCategory(storeId: string, name: string, imageUrl?: string): Promise<void> {
  const { error } = await supabase.from('categories').insert({
    store_id: storeId, name, image_url: imageUrl || null,
  });
  if (error) throw error;
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}

// ============= PRODUCTS =============
export async function getProducts(opts?: {
  storeId?: string; search?: string; activeOnly?: boolean;
}): Promise<Product[]> {
  let query = supabase.from('products').select('*, store:stores(*), category:categories(*)');
  if (opts?.storeId) query = query.eq('store_id', opts.storeId);
  if (opts?.activeOnly) query = query.eq('is_active', true);
  if (opts?.search) query = query.ilike('title', `%${opts.search}%`);
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as Product[];
}

export async function getProductById(id: string): Promise<Product | null> {
  const { data, error } = await supabase
    .from('products')
    .select('*, store:stores(*), category:categories(*)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as Product | null;
}

export async function createProduct(data: {
  store_id: string; category_id?: string | null; title: string; description?: string;
  price: number; stock: number; images: string[]; is_free_shipping?: boolean; is_active?: boolean;
}): Promise<Product> {
  const { data: product, error } = await supabase.from('products').insert(data).select().single();
  if (error) throw error;
  return product as unknown as Product;
}

export async function updateProduct(id: string, data: Partial<Product>): Promise<void> {
  const { error } = await supabase.from('products').update(data).eq('id', id);
  if (error) throw error;
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
}

// ============= ORDERS =============
export async function getOrders(storeId?: string): Promise<Order[]> {
  let query = supabase.from('orders').select('*, store:stores(*), items:order_items(*)');
  if (storeId) query = query.eq('store_id', storeId);
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as Order[];
}

export async function getOrderById(id: string): Promise<Order | null> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, store:stores(*), items:order_items(*)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as Order | null;
}

export async function createOrder(data: {
  store_id: string; customer_name: string; customer_phone: string;
  wilaya: string; commune: string; address?: string;
  total_amount: number; delivery_fee: number; delivery_type: 'home' | 'desk';
  notes?: string; items: Array<{
    product_id: string | null; product_title: string; quantity: number;
    unit_price: number; total_price: number;
  }>;
}): Promise<Order> {
  const { store_id, items, ...orderData } = data;
  const { data: order, error } = await supabase
    .from('orders')
    .insert({ ...orderData, store_id })
    .select()
    .single();
  if (error) throw error;
  const newOrder = order as unknown as Order;

  for (const item of items) {
    const { error: itemError } = await supabase.from('order_items').insert({
      order_id: newOrder.id, ...item,
    });
    if (itemError) throw itemError;
  }

  return newOrder;
}

export async function updateOrderStatus(id: string, status: Order['status']): Promise<void> {
  const { error } = await supabase.from('orders').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function flagOrderDisputed(id: string, reason: string): Promise<void> {
  const { error } = await supabase.from('orders').update({
    is_disputed: true,
    dispute_reason: reason,
    dispute_status: 'open',
  }).eq('id', id);
  if (error) throw error;
}

export async function resolveDispute(id: string, status: 'frozen' | 'resolved' | 'refunded', resolution: string): Promise<void> {
  const { error } = await supabase.from('orders').update({
    dispute_status: status,
    dispute_resolution: resolution,
  }).eq('id', id);
  if (error) throw error;
}

export async function deleteOrder(id: string): Promise<void> {
  const { error } = await supabase.from('orders').delete().eq('id', id);
  if (error) throw error;
}

// ============= PROFILES (admin) =============
export async function getProfiles(opts?: { kycStatus?: KycStatus; role?: Profile['role'] }): Promise<Profile[]> {
  let query = supabase.from('profiles').select('*');
  if (opts?.kycStatus) query = query.eq('kyc_status', opts.kycStatus);
  if (opts?.role) query = query.eq('role', opts.role);
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as Profile[];
}

export async function updateProfile(id: string, data: Partial<Profile>): Promise<void> {
  const { error } = await supabase.from('profiles').update(data).eq('id', id);
  if (error) throw error;
}

export async function updateKycStatus(
  userId: string,
  status: KycStatus,
  rejectionReason?: string,
): Promise<void> {
  const update: Record<string, unknown> = { kyc_status: status };
  if (status === 'rejected' && rejectionReason) {
    update.kyc_rejection_reason = rejectionReason;
  }
  if (status === 'approved') {
    update.kyc_rejection_reason = null;
  }
  const { error } = await supabase.from('profiles').update(update).eq('id', userId);
  if (error) throw error;
}

// ============= KYC DOCUMENTS =============
export async function uploadKycDocument(userId: string, file: File, type: 'front' | 'back' | 'selfie'): Promise<string> {
  const ext = file.name.split('.').pop();
  const path = `${userId}/${type}.${ext}`;
  const { error } = await supabase.storage
    .from('kyc-documents')
    .upload(path, file, { upsert: true });
  if (error) throw error;
  const { data: urlData } = supabase.storage.from('kyc-documents').getPublicUrl(path);
  return urlData.publicUrl;
}

export async function submitKyc(
  userId: string,
  data: {
    national_id_number: string;
    date_of_birth: string;
    id_card_front_url: string;
    id_card_back_url: string;
    selfie_url: string;
  },
): Promise<void> {
  const { error } = await supabase.from('profiles').update({
    ...data,
    kyc_status: 'pending',
    kyc_rejection_reason: null,
  }).eq('id', userId);
  if (error) throw error;
}

// ============= PLATFORM SETTINGS =============
export async function getPlatformSettings(): Promise<PlatformSettings | null> {
  const { data, error } = await supabase
    .from('platform_settings')
    .select('*')
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data as PlatformSettings | null;
}

export async function updatePlatformSettings(id: string, data: Partial<PlatformSettings>): Promise<void> {
  const { error } = await supabase.from('platform_settings').update(data).eq('id', id);
  if (error) throw error;
}

// ============= COMPLAINTS =============
export async function getComplaints(): Promise<Complaint[]> {
  const { data, error } = await supabase
    .from('complaints')
    .select('*, store:stores(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as Complaint[];
}

export async function createComplaint(data: {
  store_id: string;
  subject: string;
  description: string;
}): Promise<void> {
  const { error } = await supabase.from('complaints').insert(data);
  if (error) throw error;
}

export async function updateComplaintStatus(id: string, status: Complaint['status']): Promise<void> {
  const { error } = await supabase.from('complaints').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function deleteComplaint(id: string): Promise<void> {
  const { error } = await supabase.from('complaints').delete().eq('id', id);
  if (error) throw error;
}

// ============= ADMIN: BAN/DELETE MERCHANT =============
export async function deleteStore(id: string): Promise<void> {
  const { error } = await supabase.from('stores').delete().eq('id', id);
  if (error) throw error;
}

export async function deleteProfile(id: string): Promise<void> {
  const { error } = await supabase.from('profiles').delete().eq('id', id);
  if (error) throw error;
}

export async function banMerchant(userId: string): Promise<void> {
  const { error } = await supabase.from('profiles').update({
    is_suspended: true,
    kyc_status: 'rejected',
    kyc_rejection_reason: 'تم حظر الحساب من قبل الإدارة',
  }).eq('id', userId);
  if (error) throw error;
}

// ============= REELS =============
export async function getReels(): Promise<Reel[]> {
  const { data, error } = await supabase
    .from('reels')
    .select('*, product:products(*, store:stores(*))')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data || []) as unknown as Reel[];
}

const REEL_VIDEO_EXTENSIONS: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

export async function uploadReelVideo(userId: string, file: File): Promise<string> {
  const ext = REEL_VIDEO_EXTENSIONS[file.type];
  if (!ext) throw new Error('unsupported video type');
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('reels').upload(path, file, { contentType: file.type });
  if (error) throw error;
  const { data } = supabase.storage.from('reels').getPublicUrl(path);
  return data.publicUrl;
}

export async function createReel(data: { video_url: string; caption?: string; product_id?: string | null }): Promise<void> {
  const { error } = await supabase.from('reels').insert(data);
  if (error) throw error;
}

// ============= REEL LIKES & COMMENTS =============
export async function getReelLikeCounts(reelIds: string[]): Promise<Record<string, number>> {
  if (reelIds.length === 0) return {};
  const { data, error } = await supabase
    .from('reel_likes')
    .select('reel_id')
    .in('reel_id', reelIds);
  if (error) throw error;
  const counts: Record<string, number> = {};
  for (const row of data ?? []) counts[row.reel_id] = (counts[row.reel_id] ?? 0) + 1;
  return counts;
}

export async function getMyLikedReelIds(reelIds: string[], userId: string): Promise<string[]> {
  if (reelIds.length === 0 || !userId) return [];
  const { data, error } = await supabase
    .from('reel_likes')
    .select('reel_id')
    .in('reel_id', reelIds)
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).map((row) => row.reel_id as string);
}

export async function likeReel(reelId: string): Promise<void> {
  const { error } = await supabase.from('reel_likes').insert({ reel_id: reelId });
  if (error) throw error;
}

export async function unlikeReel(reelId: string): Promise<void> {
  const { error } = await supabase.from('reel_likes').delete().eq('reel_id', reelId);
  if (error) throw error;
}

export interface ReelCommentRow {
  id: string;
  reel_id: string;
  user_id: string;
  author_name: string;
  comment: string;
  created_at: string;
}

export async function getReelComments(reelId: string): Promise<ReelCommentRow[]> {
  const { data, error } = await supabase
    .from('reel_comments')
    .select('*')
    .eq('reel_id', reelId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as ReelCommentRow[];
}

export async function getReelCommentCounts(reelIds: string[]): Promise<Record<string, number>> {
  if (reelIds.length === 0) return {};
  const { data, error } = await supabase
    .from('reel_comments')
    .select('reel_id')
    .in('reel_id', reelIds);
  if (error) throw error;
  const counts: Record<string, number> = {};
  for (const row of data ?? []) counts[row.reel_id] = (counts[row.reel_id] ?? 0) + 1;
  return counts;
}

export async function createReelComment(reelId: string, comment: string): Promise<void> {
  const { error } = await supabase.from('reel_comments').insert({ reel_id: reelId, comment });
  if (error) throw error;
}

// ============= ANNOUNCEMENTS =============
export async function getActiveAnnouncements(): Promise<Announcement[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as Announcement[];
}

export async function getAllAnnouncements(): Promise<Announcement[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as Announcement[];
}

export async function createAnnouncement(data: { message: string; target_audience: Announcement['target_audience'] }): Promise<void> {
  const { error } = await supabase.from('announcements').insert(data);
  if (error) throw error;
}

export async function updateAnnouncement(id: string, data: Partial<Announcement>): Promise<void> {
  const { error } = await supabase.from('announcements').update(data).eq('id', id);
  if (error) throw error;
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const { error } = await supabase.from('announcements').delete().eq('id', id);
  if (error) throw error;
}

// ============= ADS =============
export async function getActiveAds(placement?: Ad['placement']): Promise<Ad[]> {
  let query = supabase.from('ads').select('*').eq('is_active', true);
  if (placement) query = query.in('placement', [placement, 'both']);
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as Ad[];
}

export async function getAllAds(): Promise<Ad[]> {
  const { data, error } = await supabase
    .from('ads')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as Ad[];
}

export async function createAd(data: { title: string; image_url: string; target_url: string; placement: Ad['placement'] }): Promise<void> {
  const { error } = await supabase.from('ads').insert(data);
  if (error) throw error;
}

export async function updateAd(id: string, data: Partial<Ad>): Promise<void> {
  const { error } = await supabase.from('ads').update(data).eq('id', id);
  if (error) throw error;
}

export async function deleteAd(id: string): Promise<void> {
  const { error } = await supabase.from('ads').delete().eq('id', id);
  if (error) throw error;
}

export async function uploadAdImage(file: File): Promise<string> {
  const ext = file.name.split('.').pop();
  const path = `ads/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('ads').upload(path, file, { contentType: file.type });
  if (error) throw error;
  const { data } = supabase.storage.from('ads').getPublicUrl(path);
  return data.publicUrl;
}

// ============= CSV EXPORT =============
export function exportToCsv(filename: string, rows: Record<string, unknown>[]): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (val: unknown): string => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const csv = [headers.join(','), ...rows.map((row) => headers.map((h) => escape(row[h])).join(','))].join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
