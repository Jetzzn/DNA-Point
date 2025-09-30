
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../services/supabaseService';
import type { Redemption, Reward } from '../../types';
import Spinner from '../../components/Spinner';
import AdminHeader from '../../components/AdminHeader';
import { useAuth } from '../../hooks/useAuth';

type ClaimedRedemption = Redemption & { 
  user: { full_name: string } | null;
  rewards: { zone_id: number } | null 
};

const AdminHistoryPage: React.FC = () => {
  const { admin } = useAuth();
  const [history, setHistory] = useState<ClaimedRedemption[]>([]);
  const [rewardsInZone, setRewardsInZone] = useState<Reward[]>([]);
  const [selectedRewardId, setSelectedRewardId] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!admin) {
      setHistory([]);
      setIsLoading(false);
      return;
    }

    const fetchHistoryAndRewards = async () => {
      setIsLoading(true);
      const [data, rewardsData] = await Promise.all([
        supabase.getClaimedRedemptions(admin.zone_id),
        supabase.getRewards(admin.zone_id)
      ]);
      setHistory(data);
      setRewardsInZone(rewardsData);
      setIsLoading(false);
    };

    fetchHistoryAndRewards();
    
  }, [admin]);

  const filteredHistory = useMemo(() => {
    if (selectedRewardId === 'all') {
      return history;
    }
    return history.filter(item => item.reward_id === parseInt(selectedRewardId, 10));
  }, [history, selectedRewardId]);

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <AdminHeader title="ประวัติการสแกน" showBack={true} />
      <main className="flex-grow p-4">
        <div className="mb-4">
          <label htmlFor="reward-filter" className="block text-sm font-medium text-gray-700 mb-1">
            กรองตามกิจกรรม:
          </label>
          <select
            id="reward-filter"
            value={selectedRewardId}
            onChange={(e) => setSelectedRewardId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary transition bg-white"
            aria-label="กรองประวัติการแลกกิจกรรม"
          >
            <option value="all">กิจกรรมทั้งหมด</option>
            {rewardsInZone.map(reward => (
              <option key={reward.id} value={reward.id}>
                {reward.name}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center h-full pt-20"><Spinner /></div>
        ) : filteredHistory.length === 0 ? (
          <p className="text-center text-gray-500 mt-8">
            {selectedRewardId === 'all'
              ? 'ยังไม่มีประวัติการสแกนสำหรับโซนนี้'
              : 'ไม่พบประวัติการสแกนสำหรับกิจกรรมที่เลือก'}
          </p>
        ) : (
          <div className="space-y-3">
            {filteredHistory.map(item => (
              <div key={item.id} className="bg-white p-4 rounded-lg shadow-sm border">
                <p className="font-bold text-lg text-gray-800">{item.reward_name}</p>
                <p className="text-sm text-gray-600">
                  <span className="font-semibold">ลูกค้า:</span> {item.user?.full_name || 'ไม่พบข้อมูล'}
                </p>
                <p className="text-sm text-gray-500">
                  <span className="font-semibold">วันที่สแกน:</span> {item.claimed_at ? new Date(item.claimed_at).toLocaleString('th-TH') : 'N/A'}
                </p>
                <p className="text-sm font-semibold text-red-500">-{item.points_spent} คะแนน</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminHistoryPage;
