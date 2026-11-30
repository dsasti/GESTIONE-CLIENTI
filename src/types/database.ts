export type PointsMode = 'per_euro' | 'per_visit';
export type UserRole = 'customer' | 'admin';
export type PointTransactionType = 'earn' | 'redeem' | 'bonus' | 'adjust';
export type DiscountType = 'percentage' | 'fixed';

export interface CustomFieldDef {
  id: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select';
  required: boolean;
  options?: string[];
}

export interface RegistrationFieldsConfig {
  phone: { enabled: boolean; required: boolean };
  birth_date: { enabled: boolean; required: boolean };
  city: { enabled: boolean; required: boolean };
  custom_fields: CustomFieldDef[];
}

export interface BusinessSettings {
  id: number;
  business_name: string;
  logo_url: string;
  bg_logo_size?: number;
  bg_logo_opacity?: number;
  primary_color: string;
  secondary_color: string;
  currency: string;
  contact_email: string;
  contact_phone: string;
  address: string;
  privacy_policy_text: string;
  points_mode: PointsMode;
  euros_per_point: number;
  points_per_visit: number;
  welcome_bonus_points: number;
  registration_fields: RegistrationFieldsConfig;
  updated_at: string;
}

export interface Profile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  birth_date: string | null;
  city: string;
  custom_data: Record<string, string>;
  role: UserRole;
  card_code: string;
  points_balance: number;
  privacy_accepted: boolean;
  marketing_accepted: boolean;
  created_at: string;
  updated_at: string;
}

export interface PointTransaction {
  id: string;
  user_id: string;
  amount: number;
  type: PointTransactionType;
  purchase_amount: number | null;
  description: string;
  created_by: string | null;
  created_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_type: DiscountType;
  discount_value: number;
  min_spend: number;
  valid_from: string;
  valid_until: string | null;
  is_active: boolean;
  assigned_user_id: string | null;
  created_at: string;
}

export interface CouponRedemption {
  id: string;
  coupon_id: string;
  user_id: string;
  redeemed_by: string | null;
  redeemed_at: string;
}

export interface GiftCard {
  id: string;
  code: string;
  user_id: string | null;
  recipient_name: string;
  recipient_email: string;
  initial_balance: number;
  remaining_balance: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface GiftCardTransaction {
  id: string;
  gift_card_id: string;
  amount: number;
  balance_after: number;
  description: string;
  created_by: string | null;
  created_at: string;
}

export interface NewsPost {
  id: string;
  title: string;
  body: string;
  image_url: string;
  push_sent: boolean;
  published_at: string;
  created_by: string | null;
}

export interface PushSubscriptionRecord {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_agent: string;
  created_at: string;
}
