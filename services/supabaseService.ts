

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { User, Reward, Redemption, Merchant, Transaction, RedemptionDetails, ZoneAdmin } from '../types';

/*
  ================================================================================
  IMPORTANT SECURITY UPDATE: Row Level Security (RLS) for 'user' table
  ================================================================================
  To fulfill the requirement that users cannot edit their own profile data after
  registration, and to enhance overall application security, the following SQL
  should be executed in your Supabase SQL Editor.

  This change moves data modification logic into secure database functions and
  then locks down the 'user' table to prevent unauthorized modifications.

  --- STEP 1: Create a function to update user survey data ---

  create or replace function update_user_survey(
    p_user_id integer,
    p_q1 text[] default null,
    p_q2 text[] default null,
    p_q3 text[] default null,
    p_q4 text[] default null,
    p_q5 text[] default null
  )
  returns public."user"
  language plpgsql
  security definer
  as $$
  declare
    v_updated_user public."user";
  begin
    update public."user"
    set
      question_1 = p_q1,
      question_2 = p_q2,
      question_3 = p_q3,
      question_4 = p_q4,
      question_5 = p_q5
    where id = p_user_id
    returning * into v_updated_user;
    
    return v_updated_user;
  end;
  $$;


  --- STEP 2: Create a function to claim points from a transaction ---

  create or replace function claim_points_from_transaction(
    p_transaction_id uuid,
    p_user_id integer
  )
  returns table (
    success boolean,
    message text,
    points_awarded integer
  )
  language plpgsql
  security definer
  as $$
  declare
    v_transaction public.transactions;
  begin
    -- 1. Fetch transaction and lock the row to prevent race conditions
    select * into v_transaction from public.transactions where id = p_transaction_id for update;

    if v_transaction is null then
      return query select false, 'QR Code ไม่ถูกต้อง', 0;
      return;
    end if;

    -- 2. Check if already claimed
    if v_transaction.claimed_by_user_id is not null then
      return query select false, 'QR Code นี้ถูกใช้งานไปแล้ว', 0;
      return;
    end if;

    -- 3. Mark transaction as claimed first. This ensures the QR is "used"
    --    regardless of whether points are awarded.
    update public.transactions
    set 
      claimed_by_user_id = p_user_id,
      claimed_at = now()
    where id = p_transaction_id;

    -- 4. If there are points to award, update the user's balance.
    if v_transaction.points_awarded > 0 then
      update public."user"
      set points = points + v_transaction.points_awarded
      where id = p_user_id;

      -- If the user update fails, the exception will cause a rollback.
      if not found then
        raise exception 'User with ID % not found. Rolling back.', p_user_id;
      end if;
      
      return query select true, 'ได้รับ ' || v_transaction.points_awarded || ' คะแนนสำเร็จ!', v_transaction.points_awarded;

    else
      -- 5. If no points to award, the transaction is still claimed, but the user is notified.
      return query select false, 'ยอดไม่ถึง 100 บาท ไม่ได้รับคะแนน', 0;
    end if;

  exception
    when others then
      -- If any error occurs (like the user not found exception),
      -- the entire transaction is rolled back automatically.
      return query select false, 'เกิดข้อผิดพลาดร้ายแรง กรุณาลองใหม่', 0;
  end;
  $$;


  --- STEP 3: Enable Row Level Security on the 'user' table and add policies ---

  -- First, enable RLS. This will deny all access by default.
  alter table public."user" enable row level security;

  -- Create a policy to allow public read access on the user table.
  -- NOTE: This maintains the current behavior. For higher security, this should
  -- be restricted to logged-in users viewing their own data, but that
  -- requires refactoring the app's authentication flow.
  create policy "Allow public read access for all users"
  on public."user" for select
  using (true);

  -- Create a policy to PREVENT any direct updates to the user table.
  -- All legitimate updates (points, surveys) are now done via SECURITY DEFINER functions.
  create policy "Disallow updates for all users"
  on public."user" for update
  using (false);
  
  -- (Optional but recommended) Disallow direct inserts and deletes as well
  create policy "Disallow inserts for all users"
  on public."user" for insert
  with check (false);

  create policy "Disallow deletes for all users"
  on public."user" for delete
  using (false);

*/


// --- Supabase Configuration ---
// IMPORTANT FOR PRODUCTION:
// For a real-world application, these keys should be stored in environment
// variables and not hardcoded in the source code for security reasons.

const supabaseUrl = 'https://eeotixwvwphvcgysajys.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVlb3RpeHd2d3BodmNneXNhanlzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczMTM0NzMsImV4cCI6MjA3Mjg4OTQ3M30.SUE-mxkCEXp63KNJXQB4EbwhnyO2ZuLXFAbaU1NHT6E';

// This check ensures the app has the necessary credentials to run.
if (!supabaseUrl || !supabaseAnonKey) {
  const errorMessageContainer = document.getElementById('root');
  if (errorMessageContainer) {
    errorMessageContainer.innerHTML = `<div style="font-family: sans-serif; padding: 2rem; text-align: center; background: #fff1f2; color: #9f1239; border: 1px solid #fecaca; border-radius: 8px; margin: 2rem;">
      <h1 style="font-size: 1.5rem; font-weight: bold;">Configuration Error</h1>
      <p>The Supabase URL and anonymous key must be configured in <strong>services/supabaseService.ts</strong>.</p>
    </div>`;
  }
  throw new Error("Supabase URL and anonymous key must be configured in services/supabaseService.ts");
}

// Initialize the Supabase client with the credentials.
export const supabaseClient: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

class SupabaseService {
  // User Auth
  async registerUser(userData: Omit<User, 'id' | 'points'>): Promise<User | null> {
    const { data, error } = await supabaseClient
      .from('user')
      .insert([{ ...userData, points: 0 }])
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('เบอร์โทรศัพท์นี้ถูกใช้งานแล้ว');
      }
      console.error('Error registering user:', error.message);
      throw new Error('เกิดข้อผิดพลาดในการสมัครสมาชิก');
    }
    
    return data as User;
  }

  async updateUserSurvey(userId: number, responses: Partial<Pick<User, 'question_1' | 'question_2' | 'question_3' | 'question_4' | 'question_5'>>): Promise<User | null> {
    const { data, error } = await supabaseClient.rpc('update_user_survey', {
      p_user_id: userId,
      p_q1: responses.question_1 || null,
      p_q2: responses.question_2 || null,
      p_q3: responses.question_3 || null,
      p_q4: responses.question_4 || null,
      p_q5: responses.question_5 || null,
    })
    .single();
  
    if (error) {
      console.error('Error calling update_user_survey RPC:', error);
      throw new Error('เกิดข้อผิดพลาดในการอัปเดตข้อมูล');
    }
    
    return data as User;
  }
  
  async loginUser(phone: string): Promise<User | null> {
    const { data, error } = await supabaseClient
      .from('user')
      .select('*')
      .eq('phone_number', phone)
      .single();

    if (error) {
      if (error.code !== 'PGRST116') {
        console.error('Error logging in:', error.message);
      }
      return null;
    }

    if (data) {
      sessionStorage.setItem('sb_user_id', data.id.toString());
    }
    return data as User | null;
  }

  async logoutUser() {
    sessionStorage.removeItem('sb_user_id');
  }

  async getSessionUser(): Promise<User | null> {
    const userId = sessionStorage.getItem('sb_user_id');
    if (!userId) return null;
    
    const { data, error } = await supabaseClient
      .from('user')
      .select('*')
      .eq('id', parseInt(userId, 10))
      .single();
    
    if (error) {
      console.error('Error getting session user:', error.message);
      this.logoutUser();
      return null;
    }
    
    return data as User | null;
  }

  // Admin Auth
  async loginAdmin(password: string): Promise<ZoneAdmin | null> {
    // SECURITY WARNING: This is NOT a secure way to handle authentication.
    // Passwords should NEVER be stored or compared in plain text.
    // This code assumes a 'zone_admins' table exists with a plain text 'password' column.
    // In a production environment, you MUST use a secure authentication method,
    // such as hashing passwords on the server-side and using a Supabase Edge Function
    // or RPC to handle the login logic securely.
    const { data, error } = await supabaseClient
      .from('zone_admins')
      .select('username, zone_id')
      .eq('password', password)
      .single();

    if (error || !data) {
      if (error && error.code !== 'PGRST116') { // PGRST116: no rows found
        console.error('Error logging in admin:', error.message);
      }
      return null;
    }
    
    const adminData = data as ZoneAdmin;
    sessionStorage.setItem('sb_zone_admin', JSON.stringify(adminData));
    return adminData;
  }

  async logoutAdmin() {
    sessionStorage.removeItem('sb_zone_admin');
  }

  async getAdminSession(): Promise<ZoneAdmin | null> {
      const adminData = sessionStorage.getItem('sb_zone_admin');
      if (adminData) {
        try {
          return JSON.parse(adminData) as ZoneAdmin;
        } catch (e) {
          console.error("Failed to parse admin session data", e);
          this.logoutAdmin();
          return null;
        }
      }
      return null;
  }

  async getZoneAdmins(): Promise<ZoneAdmin[]> {
    const { data, error } = await supabaseClient
      .from('zone_admins')
      .select('username, zone_id')
      .order('zone_id', { ascending: true });
    
    if (error) {
        console.error("Error fetching zone admins:", error);
        return [];
    }
    return data as ZoneAdmin[];
  }

  // Merchant Auth
  async loginMerchant(username: string, password: string): Promise<Merchant | null> {
    const { data, error } = await supabaseClient
      .from('merchants')
      .select('id, username')
      .eq('username', username)
      .eq('password', password) // WARNING: Plain text password. Not for production.
      .limit(1);

    if (error) {
      console.error('Error logging in merchant:', error.message);
      return null;
    }

    if (!data || data.length === 0) {
      return null;
    }

    const merchant = data[0];
    sessionStorage.setItem('sb_merchant_id', merchant.id.toString());
    return merchant as Merchant;
  }

  async logoutMerchant() {
    sessionStorage.removeItem('sb_merchant_id');
  }

  async getSessionMerchant(): Promise<Merchant | null> {
    const merchantId = sessionStorage.getItem('sb_merchant_id');
    if (!merchantId) return null;

    const { data, error } = await supabaseClient
      .from('merchants')
      .select('id, username')
      .eq('id', parseInt(merchantId, 10))
      .single();
    
    if (error) {
      console.error('Error getting session merchant:', error.message);
      this.logoutMerchant();
      return null;
    }
    return data as Merchant | null;
  }

  // Data fetching
  async getRewards(zoneId?: number): Promise<Reward[]> {
    let query = supabaseClient
      .from('rewards')
      .select('*')
      .order('points_required', { ascending: true });

    if (zoneId) {
      query = query.eq('zone_id', zoneId);
    }
    
    const { data, error } = await query;

    if (error) {
      console.error('Error fetching rewards:', error.message);
      return [];
    }
    return data as Reward[];
  }

  async getUserById(userId: number): Promise<User | null> {
    const { data, error } = await supabaseClient
      .from('user')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error) {
      console.error('Error fetching user by id:', error.message);
      return null;
    }
    return data as User | null;
  }

  /*
    NOTE TO DEVELOPER:
    The createRedemption method now relies on a PostgreSQL function (RPC) in Supabase 
    to handle redemptions atomically and prevent race conditions. You must create this
    function in your Supabase SQL Editor for the redemption logic to work.

    --- SQL for redeem_reward function ---

    create or replace function redeem_reward(
      p_user_id integer,
      p_reward_id integer
    )
    returns table (
      success boolean,
      message text,
      new_redemption jsonb
    )
    language plpgsql
    security definer
    as $$
    declare
      v_user_points integer;
      v_points_required integer;
      v_reward_name text;
      v_allow_multiple boolean; -- New variable
      v_new_redemption_record public.redemptions;
    begin
      -- Get user points and reward details
      select u.points, r.points_required, r.name, r.allow_multiple_redemptions
      into v_user_points, v_points_required, v_reward_name, v_allow_multiple
      from public."user" u, public.rewards r
      where u.id = p_user_id and r.id = p_reward_id;

      if v_user_points is null or v_points_required is null then
          return query select false, 'ไม่พบข้อมูลผู้ใช้หรือของรางวัล', null::jsonb;
          return;
      end if;

      -- 1. Check if user already redeemed this specific reward (if not allowed for multiple redemptions)
      if v_allow_multiple is not true then
        if exists (select 1 from public.redemptions where user_id = p_user_id and reward_id = p_reward_id) then
          return query select false, 'คุณเคยแลกของรางวัลนี้ไปแล้ว', null::jsonb;
          return;
        end if;
      end if;

      -- 2. Check if user has enough points
      if v_user_points < v_points_required then
        return query select false, 'คะแนนของคุณไม่เพียงพอ', null::jsonb;
        return;
      end if;

      -- 3. ATOMICALLY update reward count
      update public.rewards
      set redeemed_count = redeemed_count + 1
      where id = p_reward_id and (quantity <= 0 or redeemed_count < quantity);

      if not found then
        -- The update affected 0 rows, meaning the reward is out of stock.
        return query select false, 'สิทธิ์สำหรับของรางวัลนี้เต็มแล้ว', null::jsonb;
        return;
      end if;

      -- 4. Deduct points from user
      update public."user"
      set points = points - v_points_required
      where id = p_user_id;

      -- 5. Create redemption record
      insert into public.redemptions (user_id, reward_id, reward_name, points_spent)
      values (p_user_id, p_reward_id, v_reward_name, v_points_required)
      returning * into v_new_redemption_record;

      -- 6. Return success
      return query select true, 'แลกรับกิจกรรมสำเร็จ!', row_to_json(v_new_redemption_record)::jsonb;

    exception
      when others then
        -- If anything goes wrong, the transaction will be rolled back automatically.
        return query select false, 'เกิดข้อผิดพลาดร้ายแรงในการแลกของรางวัล', null::jsonb;
    end;
    $$;
  */
  async createRedemption(userId: number, rewardId: number): Promise<{ success: boolean; message: string; redemption?: Redemption | null }> {
    // This now calls the database function to handle the logic atomically.
    const { data, error } = await supabaseClient.rpc('redeem_reward', {
      p_user_id: userId,
      p_reward_id: rewardId,
    });

    if (error) {
      console.error('Error calling redeem_reward RPC:', error);
      return { success: false, message: 'เกิดข้อผิดพลาดในการเชื่อมต่อ' };
    }

    const result = data[0];

    if (!result.success) {
      return { success: false, message: result.message };
    }
    
    // The RPC returns the full redemption object as JSON, so no extra fetch is needed.
    return { 
        success: true, 
        message: result.message, 
        redemption: result.new_redemption as Redemption 
    };
  }

  async getRedemptionHistory(userId: number): Promise<(Redemption & { rewards: { image_url: string; zone_id: number; remark: string | null; } | null })[]> {
    const { data, error } = await supabaseClient
      .from('redemptions')
      .select(`
        *,
        rewards (
          image_url,
          zone_id,
          remark
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching redemption history:', error.message);
      return [];
    }
    return data as (Redemption & { rewards: { image_url: string; zone_id: number; remark: string | null; } | null })[];
  }

  async getRedemptionDetails(redemptionId: string): Promise<RedemptionDetails | null> {
    const { data, error } = await supabaseClient
      .from('redemptions')
      .select(`
        *,
        user:user_id (full_name),
        rewards (name, zone_id)
      `)
      .eq('id', redemptionId)
      .single();

    if (error || !data) {
      if (error) console.error('Error fetching redemption details:', error.message);
      return null;
    }

    return data as RedemptionDetails;
  }

  async claimRedemption(redemptionId: string): Promise<{ success: boolean; message: string; redemption?: Redemption }> {
    const { data: redemption, error: fetchError } = await supabaseClient
      .from('redemptions')
      .select('*')
      .eq('id', redemptionId)
      .single();
    
    if (fetchError || !redemption) {
      if (fetchError) console.error('Error fetching redemption for claim:', fetchError.message);
      return { success: false, message: 'ไม่พบ QR Code นี้ในระบบ' };
    }

    if (redemption.is_claimed) {
      return { success: false, message: 'QR Code นี้ถูกใช้งานไปแล้ว' };
    }

    const { data: updatedRedemption, error: updateError } = await supabaseClient
      .from('redemptions')
      .update({
          is_claimed: true,
          claimed_at: new Date().toISOString()
      })
      .eq('id', redemptionId)
      .select()
      .single();

    if (updateError) {
      console.error('Error claiming redemption:', updateError.message);
      return { success: false, message: 'เกิดข้อผิดพลาดในการแลกของรางวัล' };
    }

    return { success: true, message: 'แลกรับกิจกรรมสำเร็จ!', redemption: updatedRedemption as Redemption };
  }

  async getClaimedRedemptions(zoneId?: number): Promise<(Redemption & { user: { full_name: string } | null; rewards: { zone_id: number } | null })[]> {
    let query = supabaseClient
      .from('redemptions')
      .select(`
        *,
        user:user_id (
          full_name
        ),
        rewards(
          zone_id
        )
      `)
      .eq('is_claimed', true);

    if (zoneId) {
      const { data: rewardsInZone, error: rewardsError } = await supabaseClient
        .from('rewards')
        .select('id')
        .eq('zone_id', zoneId);

      if (rewardsError) {
        console.error('Error fetching rewards for zone filter:', rewardsError.message);
        return [];
      }

      const rewardIds = rewardsInZone.map(r => r.id);

      if (rewardIds.length === 0) {
        return [];
      }
      
      query = query.in('reward_id', rewardIds);
    }

    query = query.order('claimed_at', { ascending: false });

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching claimed redemptions:', error.message);
      return [];
    }
    return data as (Redemption & { user: { full_name: string } | null; rewards: { zone_id: number } | null })[];
  }

  // Merchant & Transaction Flow
  async createTransaction(merchantId: number, merchantName: string, purchaseAmount: number): Promise<Transaction | null> {
    const pointsAwarded = Math.floor(purchaseAmount / 100) * 10;
    
    const { data, error } = await supabaseClient
      .from('transactions')
      .insert({
        merchant_id: merchantId,
        merchant_name: merchantName,
        purchase_amount: purchaseAmount,
        points_awarded: pointsAwarded,
      })
      .select()
      .single();
    
    if (error) {
      console.error('Error creating transaction:', error.message);
      return null;
    }
    return data as Transaction;
  }

  async claimPointsFromTransaction(userId: number, transactionId: string): Promise<{ success: boolean; message: string; pointsAwarded?: number }> {
    const { data, error } = await supabaseClient.rpc('claim_points_from_transaction', {
      p_transaction_id: transactionId,
      p_user_id: userId
    });
  
    if (error) {
      console.error('Error calling claim_points_from_transaction RPC:', error);
      return { success: false, message: 'เกิดข้อผิดพลาดในการเชื่อมต่อ' };
    }
  
    const result = data[0];
  
    return { 
      success: result.success, 
      message: result.message, 
      pointsAwarded: result.points_awarded > 0 ? result.points_awarded : undefined
    };
  }

  async getTransactionsByMerchantId(merchantId: number): Promise<Transaction[]> {
    const { data, error } = await supabaseClient
      .from('transactions')
      .select(`
        *,
        user:claimed_by_user_id (full_name)
      `)
      .eq('merchant_id', merchantId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error fetching transactions by merchant id:', error.message);
      return [];
    }
    return data as Transaction[];
  }

  async getTransactions(): Promise<Transaction[]> {
    const { data, error } = await supabaseClient
      .from('transactions')
      .select(`
        *,
        merchants!merchant_id (username),
        user:claimed_by_user_id (full_name)
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching transactions:', error.message);
      return [];
    }
    return data as Transaction[];
  }

  async getClaimedPointsTransactions(): Promise<Transaction[]> {
    const { data, error } = await supabaseClient
      .from('transactions')
      .select(`
        *,
        merchants!merchant_id (username),
        user:claimed_by_user_id (full_name)
      `)
      .not('claimed_by_user_id', 'is', null)
      .gt('points_awarded', 0)
      .order('claimed_at', { ascending: false });

    if (error) {
      console.error('Error fetching claimed points transactions:', error.message);
      return [];
    }
    return data as Transaction[];
  }

  async getPointsHistory(userId: number): Promise<Transaction[]> {
    const { data, error } = await supabaseClient
      .from('transactions')
      .select(`
        *,
        merchants!merchant_id (username)
      `)
      .eq('claimed_by_user_id', userId)
      .gt('points_awarded', 0)
      .order('claimed_at', { ascending: false });

    if (error) {
      console.error('Error fetching points history:', error.message);
      return [];
    }
    return data as Transaction[];
  }
}

export const supabase = new SupabaseService();