



import React, { useState, useEffect, useMemo } from 'react';
import { supabase, supabaseClient } from '../../services/supabaseService';
import { useAuth } from '../../hooks/useAuth';
import type { Redemption, Transaction } from '../../types';
import Spinner from '../../components/Spinner';
import Modal from '../../components/Modal';
import { QRCodeSVG as QRCode } from 'qrcode.react';
import { QrCode } from 'lucide-react';

type UserHistoryItem = Redemption & { rewards: { image_url: string; zone_id: number; remark: string | null; } | null };

const ZONES = [
  { id: 1, name: 'THAI POP'},
  { id: 2, name: 'SIAM STYLE'},
  { id: 3, name: 'WORK & PLAY'},
  { id: 4, name: 'THAI TASTE'},
  { id: 5, name: 'LIFE STYLE & FAMILY'},
  { id: 6, name: 'Register'},
];

const HistoryPage: React.FC = () => {
  const { user } = useAuth();
  const [redemptionHistory, setRedemptionHistory] = useState<UserHistoryItem[]>([]);
  const [pointsHistory, setPointsHistory] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRedemption, setSelectedRedemption] = useState<UserHistoryItem | null>(null);
  const [activeTab, setActiveTab] = useState<'redemptions' | 'points'>('redemptions');
  
  const zoneNameMap = useMemo(() => 
    ZONES.reduce((acc, zone) => {
        acc[zone.id] = zone.name;
        return acc;
    }, {} as Record<number, string>), 
  []);

  useEffect(() => {
    if (user) {
      const fetchHistory = async () => {
        setIsLoading(true);
        const [redemptionData, pointsData] = await Promise.all([
          supabase.getRedemptionHistory(user.id),
          supabase.getPointsHistory(user.id),
        ]);
        setRedemptionHistory(redemptionData);
        setPointsHistory(pointsData);
        setIsLoading(false);
      };
      fetchHistory();
    }
  }, [user]);

  // Real-time subscription for redemption updates
  useEffect(() => {
    if (!user) return;

    const channel = supabaseClient
      .channel(`public:redemptions:user_id=eq.${user.id}`)
      .on<Redemption>(
        'postgres_changes',
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'redemptions',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          const updatedRedemption = payload.new;
          
          // Update the main history list
          setRedemptionHistory(prevHistory => 
            prevHistory.map(item => 
              item.id === updatedRedemption.id ? { ...item, ...updatedRedemption } : item
            )
          );

          // If the updated item is currently open in the modal, update that state too
          setSelectedRedemption(prevSelected => 
            prevSelected && prevSelected.id === updatedRedemption.id 
              ? { ...prevSelected, ...updatedRedemption } 
              : prevSelected
          );
        }
      )
      .subscribe();

    // Cleanup subscription on component unmount
    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [user]);


  const formatDate = (dateString: string | null) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).replace('น.', '');
  }
  
  const getQrCodeValue = (redemption: UserHistoryItem) => {
    const zoneId = redemption.rewards?.zone_id;
    const zoneName = zoneId ? zoneNameMap[zoneId] : '';
    return JSON.stringify({
      redemptionId: redemption.id,
      zoneName: zoneName || (zoneId ? `โซน ${zoneId}` : ''),
    });
  };

  if (isLoading) {
    return <div className="flex justify-center items-center h-full pt-20"><Spinner /></div>;
  }

  return (
    <div className="p-4 bg-gray-50 min-h-full">
      <h2 className="text-xl font-bold mb-4 text-gray-800">ประวัติคะแนน</h2>

      <div className="flex bg-gray-200 rounded-full p-1 mb-4">
        <button
          onClick={() => setActiveTab('redemptions')}
          className={`w-1/2 py-2 text-base font-semibold rounded-full transition-colors duration-200 ${activeTab === 'redemptions' ? 'bg-white text-primary shadow' : 'text-gray-600'}`}
          aria-pressed={activeTab === 'redemptions'}
        >
          ประวัติการแลกรางวัล
        </button>
        <button
          onClick={() => setActiveTab('points')}
          className={`w-1/2 py-2 text-base font-semibold rounded-full transition-colors duration-200 ${activeTab === 'points' ? 'bg-white text-primary shadow' : 'text-gray-600'}`}
          aria-pressed={activeTab === 'points'}
        >
          ประวัติการสะสมคะแนน
        </button>
      </div>
      
      {activeTab === 'redemptions' ? (
        redemptionHistory.length === 0 ? (
          <p className="text-center text-gray-500 mt-8">ยังไม่มีประวัติการแลกของรางวัล</p>
        ) : (
          <div className="space-y-3">
            {redemptionHistory.map(item => (
              <div key={item.id} className="bg-white rounded-lg shadow-sm border p-4 flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-gray-800">{item.reward_name}</h3>
                  <p className="text-sm text-gray-500 mt-1">{formatDate(item.created_at)}</p>
                  <p className="text-base text-accent font-bold mt-1">-{(item.points_spent ?? 0).toLocaleString()} คะแนน</p>
                </div>
                <button 
                  onClick={() => setSelectedRedemption(item)}
                  className="flex flex-col items-center text-primary text-sm font-medium"
                >
                  <QrCode size={28} />
                  <span className="mt-1">แสดง QR</span>
                </button>
              </div>
            ))}
          </div>
        )
      ) : (
        pointsHistory.length === 0 ? (
          <p className="text-center text-gray-500 mt-8">ยังไม่มีประวัติการสะสมคะแนน</p>
        ) : (
          <div className="space-y-3">
            {pointsHistory.map(item => (
              <div key={item.id} className="bg-white rounded-lg shadow-sm border p-4">
                <h3 className="font-semibold text-gray-800">
                  สะสมคะแนนจาก {item.merchants?.username || 'ร้านค้า'}
                </h3>
                <p className="text-sm text-gray-500 mt-1">{formatDate(item.claimed_at)}</p>
                <p className="text-base text-green-600 font-bold mt-1">
                  +{(item.points_awarded ?? 0).toLocaleString()} คะแนน
                </p>
              </div>
            ))}
          </div>
        )
      )}

      {selectedRedemption && (
         <Modal onClose={() => setSelectedRedemption(null)}>
            <div className="text-center p-4">
                <div className="p-4 bg-white inline-block relative">
                    <QRCode value={getQrCodeValue(selectedRedemption)} size={220} />
                    {selectedRedemption.is_claimed && (
                      <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                        <span className="text-red-600 font-bold text-2xl -rotate-12 border-4 border-red-600 p-2 select-none">ถูกใช้แล้ว</span>
                      </div>
                    )}
                </div>
                <p className="font-bold text-lg mt-4">{selectedRedemption.reward_name}</p>
                <p className="text-sm text-gray-500">โซน: {selectedRedemption.rewards?.zone_id ? zoneNameMap[selectedRedemption.rewards.zone_id] : 'N/A'}</p>
                {selectedRedemption.rewards?.remark && (
                  <p className="text-sm text-red-600 mt-2">หมายเหตุ: {selectedRedemption.rewards.remark}</p>
                )}
                <button onClick={() => setSelectedRedemption(null)} className="mt-6 w-full px-4 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">
                  {selectedRedemption.is_claimed ? 'ปิด' : 'ใช้ภายหลัง'}
                </button>
            </div>
         </Modal>
      )}
    </div>
  );
};

export default HistoryPage;