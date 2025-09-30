
export interface User {
  id: number;
  phone_number: string;
  full_name: string;
  age: number;
  gender: string;
  points: number;
  question_1?: string[];
  question_2?: string[];
  question_3?: string[];
  question_4?: string[];
  question_5?: string[];
}

export interface Reward {
  id: number;
  name: string;
  description: string;
  points_required: number;
  image_url: string;
  zone_id: number;
  quantity: number;
  redeemed_count: number;
  remark: string | null;
  allow_multiple_redemptions?: boolean;
}

export interface Redemption {
  id: string; // UUID
  user_id: number;
  reward_id: number;
  reward_name: string;
  points_spent: number;
  created_at: string; // ISO string
  is_claimed: boolean;
  claimed_at: string | null; // ISO string
}

export interface RedemptionDetails extends Redemption {
  user: { full_name: string } | null;
  rewards: { name: string; zone_id: number } | null;
}

export interface Merchant {
    id: number;
    username: string;
}

export interface Transaction {
    id: string; // UUID
    merchant_id: number;
    merchant_name?: string | null;
    purchase_amount: number;
    points_awarded: number;
    created_at: string;
    claimed_by_user_id: number | null;
    claimed_at: string | null;
    merchants?: { username: string } | null;
    user?: { full_name: string } | null;
}

export interface ZoneAdmin {
  username: string;
  zone_id: number;
}