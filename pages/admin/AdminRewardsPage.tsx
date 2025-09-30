
import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabaseService';
import type { Reward } from '../../types';
import Spinner from '../../components/Spinner';
import AdminHeader from '../../components/AdminHeader';
import { useAuth } from '../../hooks/useAuth';

type RewardWithStats = Reward & { claimed_count: number };

const AdminRewardsPage: React.FC = () => {
  const { admin } = useAuth();
  const [rewards, setRewards] = useState<RewardWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!admin) {
      setIsLoading(false);
      return;
    }

    const fetchStats = async () => {
      setIsLoading(true);
      
      const [rewardsData, claimedRedemptionsData] = await Promise.all([
        supabase.getRewards(admin.zone_id),
        supabase.getClaimedRedemptions(admin.zone_id)
      ]);

      const claimedCountsMap = claimedRedemptionsData.reduce<Record<number, number>>((acc, redemption) => {
        acc[redemption.reward_id] = (acc[redemption.reward_id] || 0) + 1;
        return acc;
      }, {});

      const combinedData: RewardWithStats[] = rewardsData.map(reward => ({
        ...reward,
        claimed_count: claimedCountsMap[reward.id] || 0,
      }));

      // Sort by most claimed, then by most redeemed
      combinedData.sort((a, b) => {
        if (b.claimed_count !== a.claimed_count) {
          return b.claimed_count - a.claimed_count;
        }
        return b.redeemed_count - a.redeemed_count;
      });

      setRewards(combinedData);
      setIsLoading(false);
    };

    fetchStats();
  }, [admin]);

  const RewardStatCard: React.FC<{ reward: RewardWithStats }> = ({ reward }) => {
    const isLimited = reward.quantity > 0;
    const remainingFromQuota = isLimited ? reward.quantity - reward.redeemed_count : Infinity;
    const quotaPercentage = isLimited && reward.quantity > 0 ? Math.round((reward.redeemed_count / reward.quantity) * 100) : 0;

    return (
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <p className="font-bold text-lg text-gray-800">{reward.name}</p>
        <div className="mt-3 space-y-2 text-base">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">แลกสิทธิ์ (สร้าง QR):</span>
            <span className="font-bold text-yellow-600">{reward.redeemed_count.toLocaleString()} ครั้ง</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-600">มาสแกนรับแล้ว:</span>
            <span className="font-bold text-primary">{reward.claimed_count.toLocaleString()} ครั้ง</span>
          </div>

          {isLimited && (
            <>
              <div className="flex justify-between items-center mt-3 pt-3 border-t">
                <span className="text-gray-600">คงเหลือ (จากโควต้า):</span>
                <span className="font-bold text-green-600">{Math.max(0, remainingFromQuota).toLocaleString()} สิทธิ์</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">โควต้าทั้งหมด:</span>
                <span className="font-bold text-gray-700">{reward.quantity.toLocaleString()} สิทธิ์</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5 mt-3">
                <div 
                  className="bg-yellow-500 h-2.5 rounded-full" 
                  style={{ width: `${quotaPercentage}%` }}
                  title={`${quotaPercentage}% ของโควต้าถูกแลกสิทธิ์แล้ว`}
                ></div>
              </div>
              <p className="text-right text-sm text-gray-500">{quotaPercentage}% ของโควต้าถูกแลก</p>
            </>
          )}
          {!isLimited && (
             <div className="flex justify-between items-center mt-3 pt-3 border-t">
                <span className="text-gray-600">จำนวน:</span>
                <span className="font-bold text-gray-700">ไม่จำกัด</span>
              </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <AdminHeader title="สถิติของรางวัล" showBack={true} />
      <main className="flex-grow p-4">
        {isLoading ? (
          <div className="flex justify-center items-center h-full pt-20"><Spinner /></div>
        ) : rewards.length === 0 ? (
          <p className="text-center text-gray-500 mt-8">
            ไม่พบข้อมูลของรางวัลสำหรับโซนนี้
          </p>
        ) : (
          <div className="space-y-3">
            {rewards.map(reward => (
              <RewardStatCard key={reward.id} reward={reward} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminRewardsPage;
