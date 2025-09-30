



import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../services/supabaseService';
import type { Reward, Redemption } from '../../types';
import RewardCard from '../../components/RewardCard';
import Spinner from '../../components/Spinner';
import Modal from '../../components/Modal';
import { useAuth } from '../../hooks/useAuth';
import { QRCodeSVG as QRCode } from 'qrcode.react';
import { LogOut, Music, Shirt, Gamepad, Utensils, Star, X, UserCircle, ScanLine, Smile, FilePenLine } from 'lucide-react';

// --- Reward Detail Modal Component ---
interface RewardDetailModalProps {
  reward: Reward;
  userPoints: number;
  isRedeemed: boolean;
  isQuotaFull: boolean;
  zoneName: string;
  onClose: () => void;
  onRedeem: () => void;
}

const RewardDetailModal: React.FC<RewardDetailModalProps> = ({
  reward,
  userPoints,
  isRedeemed,
  isQuotaFull,
  zoneName,
  onClose,
  onRedeem,
}) => {
  const canRedeem = userPoints >= reward.points_required;
  let buttonText = 'รับสิทธิ์';
  let isButtonDisabled = false;

  if (isRedeemed) {
    buttonText = 'รับสิทธิ์แล้ว';
    isButtonDisabled = true;
  } else if (isQuotaFull) {
    buttonText = 'สิทธิ์เต็ม';
    isButtonDisabled = true;
  } else if (!canRedeem) {
    isButtonDisabled = true;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fade-in" onClick={onClose}>
      <div
        className="bg-gray-50 rounded-2xl shadow-xl w-full max-w-md h-full max-h-[95vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'slide-up 0.3s ease-out' }}
      >
        <div className="flex-grow overflow-y-auto relative hide-scrollbar">
          <div className="relative">
            <img src={reward.image_url} alt={reward.name} className="w-full h-60 object-cover" />
            <button onClick={onClose} className="absolute top-4 left-4 bg-black/40 text-white rounded-full p-2 z-10 hover:bg-black/60 transition-colors">
              <X size={24} />
            </button>
          </div>
          <div className="p-5">
            <p className="text-base font-semibold text-primary">{zoneName}</p>
            <h2 className="text-2xl font-bold text-gray-800 mt-1">{reward.name}</h2>

            {reward.quantity > 0 && (
              <div className="mt-4 bg-white p-3 rounded-lg border">
                <p className="text-gray-400 text-base">จำนวนสิทธิ์คงเหลือ</p>
                <p className="font-bold text-gray-800 text-xl">{Math.max(0, reward.quantity - reward.redeemed_count)} สิทธิ์</p>
              </div>
            )}

            <div className="mt-5 border-t pt-4">
              <h3 className="font-bold text-gray-800 mb-2 text-lg">รายละเอียด</h3>
              <p className="text-gray-600 text-base leading-relaxed whitespace-pre-wrap">{reward.description}</p>
              
              
              
              
              {reward.remark && (
                <p className="text-red-600 mt-3 text-base">หมายเหตุ: {reward.remark}</p>
              )}
            </div>
            

          </div>
        </div>
        <div className="flex-shrink-0 bg-white p-4 border-t border-gray-200">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-gray-500">ใช้คะแนน</p>
              <div className="flex items-center">
                <Star size={20} className="text-yellow-400 fill-current mr-1.5" />
                <span className="font-bold text-xl text-gray-800">{(reward.points_required ?? 0).toLocaleString()}</span>
              </div>
            </div>
            <button
              onClick={onRedeem}
              disabled={isButtonDisabled}
              className="bg-secondary text-white text-base font-bold py-3 px-6 rounded-xl hover:opacity-90 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-200 shadow-md hover:shadow-lg active:scale-95"
            >
              {buttonText}
            </button>
          </div>
        </div>
      </div>
       <style>{`
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slide-up { from { transform: translateY(50px); opacity: 0.8; } to { transform: translateY(0); opacity: 1; } }
        .animate-fade-in { animation: fade-in 0.2s ease-out forwards; }
      `}</style>
    </div>
  );
};


const ZONES = [
  { id: 1, name: 'THAI POP'},
  { id: 2, name: 'SIAM STYLE'},
  { id: 3, name: 'WORK & PLAY'},
  { id: 4, name: 'THAI TASTE'},
  { id: 5, name: 'LIFESTYLE & FAMILY'},
  { id: 6, name: 'Register'},
];

const zoneIcons: { [key: number]: React.ReactNode } = {
  1: <Music size={16} className="mr-1.5" />,
  2: <Shirt size={16} className="mr-1.5" />,
  3: <Gamepad size={16} className="mr-1.5" />,
  4: <Utensils size={16} className="mr-1.5" />,
  5: <Smile size={16} className="mr-1.5" />,
  6: <FilePenLine size={16} className="mr-1.5" />,
};

const MainPage: React.FC = () => {
  const [allRewards, setAllRewards] = useState<Reward[]>([]);
  const [userRedemptions, setUserRedemptions] = useState<Redemption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [generatedRedemption, setGeneratedRedemption] = useState<Redemption | null>(null);
  const [qrCodeValue, setQrCodeValue] = useState('');
  const [qrCodeRemark, setQrCodeRemark] = useState<string | null>(null);
  const [selectedZone, setSelectedZone] = useState<number | null>(null);
  const [showProfileDrawer, setShowProfileDrawer] = useState(false);
  const [showPdpaModal, setShowPdpaModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const zoneNameMap = useMemo(() => 
    ZONES.reduce((acc, zone) => {
        acc[zone.id] = zone.name;
        return acc;
    }, {} as Record<number, string>), 
  []);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      const rewardsPromise = supabase.getRewards();
      const redemptionsPromise = user ? supabase.getRedemptionHistory(user.id) : Promise.resolve([]);
      
      const [rewardsData, redemptionsData] = await Promise.all([rewardsPromise, redemptionsPromise]);
      
      setAllRewards(rewardsData);
      setUserRedemptions(redemptionsData as Redemption[]);
      setIsLoading(false);
    };
    fetchData();
  }, [user]);

  const redeemedRewardIds = useMemo(() => {
    return new Set(userRedemptions.map(r => r.reward_id));
  }, [userRedemptions]);

  const filteredRewards = useMemo(() => {
    const rewardsToFilter = selectedZone === null
      ? allRewards
      : allRewards.filter(reward => reward.zone_id === selectedZone);
    
    // Status: 0 for available, 1 for redeemed, 2 for quota full
    const getRewardStatus = (reward: Reward): number => {
        // A reward is considered "redeemed" for sorting/display purposes ONLY if it doesn't allow multiple redemptions.
        const isRedeemed = !reward.allow_multiple_redemptions && redeemedRewardIds.has(reward.id);
        const isQuotaFull = reward.quantity > 0 && reward.redeemed_count >= reward.quantity;
        
        if (!isRedeemed && !isQuotaFull) return 0; // Can redeem
        if (isRedeemed) return 1; // Already redeemed (and can't redeem again)
        if (isQuotaFull) return 2; // Quota full
        return 0;
    };

    return [...rewardsToFilter].sort((a, b) => {
        const statusA = getRewardStatus(a);
        const statusB = getRewardStatus(b);

        if (statusA !== statusB) {
            return statusA - statusB;
        }
        
        const pointsDifference = a.points_required - b.points_required;
        if (pointsDifference !== 0) {
            return pointsDifference;
        }
        
        return a.name.localeCompare(b.name, 'th');
    });

  }, [selectedZone, allRewards, redeemedRewardIds]);


  const handleLogout = () => {
    setShowProfileDrawer(false);
    setShowLogoutConfirm(true);
  };
  
  const confirmLogout = () => {
    logout();
    navigate('/login');
  };

  const handleCardClick = (reward: Reward) => {
    setSelectedReward(reward);
    setShowDetailModal(true);
  };

  const handleRedeemRequest = () => {
    if (!selectedReward) return;
    setShowDetailModal(false);
    setShowConfirmModal(true);
  };
  
  const confirmRedemption = async () => {
    if (!selectedReward || !user) return;

    const redemptionButton = document.querySelector('.confirm-redeem-btn') as HTMLButtonElement | null;
    if (redemptionButton) redemptionButton.disabled = true;

    setShowConfirmModal(false);

    try {
        const result = await supabase.createRedemption(user.id, selectedReward.id);
    
        if (result.success && result.redemption) {
            const zoneName = zoneNameMap[selectedReward.zone_id] || `โซน ${selectedReward.zone_id}`;
            const qrData = JSON.stringify({
              redemptionId: result.redemption.id,
              zoneName: zoneName,
            });
            setQrCodeValue(qrData);
            setGeneratedRedemption(result.redemption);
            setQrCodeRemark(selectedReward.remark);
            setShowQrModal(true);
    
            const updatedUser = await supabase.getUserById(user.id);
            if (updatedUser) updateUser(updatedUser);
    
            const redemptionsData = await supabase.getRedemptionHistory(user.id);
            setUserRedemptions(redemptionsData as Redemption[]);
    
            const rewardsData = await supabase.getRewards();
            setAllRewards(rewardsData);
    
        } else {
            alert(result.message);
        }
    } catch (error) {
         console.error("Redemption error:", error);
         alert("เกิดข้อผิดพลาดระหว่างการแลกของรางวัล");
    } finally {
         if (redemptionButton) redemptionButton.disabled = false;
         setSelectedReward(null);
    }
  };

  const closeQrModal = () => {
    setShowQrModal(false);
    setQrCodeValue('');
    setQrCodeRemark(null);
  }

  if (isLoading && !user) {
    return <div className="flex justify-center items-center h-screen"><Spinner /></div>;
  }

  return (
    <div className="bg-gray-50 min-h-full">
      <div className="relative bg-white py-3 shadow-sm flex justify-end items-center px-4 sticky top-0 z-20">
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <img src="http://in2it-service.com/DNA/dna-logo.png" alt="IN2IT Logo" className="h-14" />
          </div>
          <div>
              <button onClick={() => setShowProfileDrawer(true)} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                  <UserCircle size={24} className="text-gray-700" />
              </button>
          </div>
      </div>

      <div className="bg-white p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Welcome! {user?.full_name?.split(' ')[0]}</h1>
        <div 
          className="rounded-xl p-6 text-center shadow"
          style={{
            backgroundImage: 'linear-gradient(to right, #e6008a, #ffa200)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
            <p className="text-white/90 text-base font-medium">คะแนนของฉัน</p>
            <p className="text-5xl font-bold text-white my-2">{(user?.points ?? 0).toLocaleString()}</p>
            <p className="text-white font-semibold">Point(s)</p>
        </div>
        <button 
          onClick={() => navigate('/app/collect-points')}
          className="w-full bg-gray-800 text-white font-bold py-4 px-4 rounded-xl shadow-sm hover:bg-gray-700 transition duration-300 mt-4 flex items-center justify-center text-center"
        >
          <ScanLine size={20} className="mr-2" />
          สแกนเพื่อสะสมคะแนน
        </button>
      </div>
      
      <div className="px-4 mt-2">
        <h2 className="text-xl font-bold text-gray-800 mb-4 px-2">แลกรับกิจกรรม</h2>
        <div className="flex overflow-x-auto gap-2 hide-scrollbar pb-2">
            <button
            onClick={() => setSelectedZone(null)}
            className={`px-4 py-2 text-base font-semibold rounded-full transition-colors duration-200 flex items-center justify-center flex-shrink-0 ${selectedZone === null ? 'bg-primary text-white shadow-md' : 'bg-white text-gray-700 shadow-sm'}`}
            >
            ทั้งหมด
            </button>
            {ZONES.map(zone => (
             <button
                key={zone.id}
                onClick={() => setSelectedZone(zone.id)}
                className={`px-4 py-2 text-base font-semibold rounded-full transition-colors duration-200 flex items-center justify-center flex-shrink-0 ${selectedZone === zone.id ? 'bg-primary text-white shadow-md' : 'bg-white text-gray-700 shadow-sm'}`}
                >
                {zoneIcons[zone.id]}
                {zone.name}
             </button>
            ))}
        </div>
      </div>

      <div className="space-y-3 px-4 pt-4 pb-4">
        {isLoading ? (
          <div className="flex justify-center pt-8"><Spinner/></div>
        ) : filteredRewards.length > 0 ? (
          filteredRewards.map(reward => (
            <RewardCard 
              key={reward.id} 
              reward={reward}
              onClick={handleCardClick} 
              zoneName={zoneNameMap[reward.zone_id] || `โซน ${reward.zone_id}`}
              isRedeemed={!reward.allow_multiple_redemptions && redeemedRewardIds.has(reward.id)}
              isQuotaFull={reward.quantity > 0 && reward.redeemed_count >= reward.quantity}
              canRedeem={(user?.points ?? 0) >= reward.points_required}
            />
          ))
        ) : (
          <p className="text-center text-gray-500 pt-8">ไม่พบของรางวัลในโซนนี้</p>
        )}
      </div>

      {showDetailModal && selectedReward && (
        <RewardDetailModal
          reward={selectedReward}
          userPoints={user?.points || 0}
          zoneName={zoneNameMap[selectedReward.zone_id]}
          isRedeemed={!selectedReward.allow_multiple_redemptions && redeemedRewardIds.has(selectedReward.id)}
          isQuotaFull={selectedReward.quantity > 0 && selectedReward.redeemed_count >= selectedReward.quantity}
          onClose={() => setShowDetailModal(false)}
          onRedeem={handleRedeemRequest}
        />
      )}

      {showConfirmModal && selectedReward && (
        <Modal onClose={() => setShowConfirmModal(false)}>
          <h3 className="text-xl font-bold mb-4 text-center">ยืนยันการใช้คะแนน</h3>
          <p className="mb-6 text-center text-gray-600">
            ยืนยันจะใช้ "<b>{(selectedReward.points_required || 0).toLocaleString()} คะแนน</b>"
            <br />
            สำหรับกิจกรรม "<b>{selectedReward.name}</b>"
          </p>
          <div className="flex justify-center space-x-4">
            <button onClick={() => setShowConfirmModal(false)} className="px-6 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 font-semibold">ยกเลิก</button>
            <button onClick={confirmRedemption} className="px-6 py-2 bg-primary text-white rounded-lg hover:opacity-90 font-semibold confirm-redeem-btn">ยืนยัน</button>
          </div>
        </Modal>
      )}

      {showQrModal && generatedRedemption && qrCodeValue && (
         <Modal onClose={closeQrModal}>
            <div className="text-center p-4">
                <div className="p-4 bg-white inline-block">
                    <QRCode value={qrCodeValue} size={220} />
                </div>
                <p className="font-bold text-lg mt-4">{generatedRedemption.reward_name}</p>
                <p className="text-sm text-gray-500">โซน: {JSON.parse(qrCodeValue).zoneName}</p>
                {qrCodeRemark && (
                    <p className="text-sm text-red-600 mt-2">หมายเหตุ: {qrCodeRemark}</p>
                )}
                 <button onClick={closeQrModal} className="mt-6 w-full px-4 py-2 bg-gray-200 text-gray-800 font-semibold rounded-lg hover:bg-gray-300">ใช้ภายหลัง</button>
            </div>
         </Modal>
      )}

      {/* Profile Drawer */}
        <div 
          className={`fixed inset-0 z-30 transition-opacity ${showProfileDrawer ? 'bg-black bg-opacity-50' : 'bg-transparent pointer-events-none'}`}
          onClick={() => setShowProfileDrawer(false)}
          aria-hidden={!showProfileDrawer}
        ></div>
        <div 
          className={`fixed top-0 right-0 h-full w-4/5 max-w-xs bg-white shadow-xl z-40 transform transition-transform duration-300 ease-in-out ${showProfileDrawer ? 'translate-x-0' : 'translate-x-full'}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-drawer-title"
        >
          {user && (
            <div className="p-4 flex flex-col h-full">
              <div className="flex-grow">
                <div className="text-center pt-6">
                  <UserCircle size={64} className="mx-auto text-gray-300 mb-3" />
                  <h2 id="profile-drawer-title" className="text-2xl font-bold text-gray-800">{user.full_name}</h2>
                  <div className="mt-2 inline-flex items-center bg-yellow-100 text-yellow-800 text-base font-semibold px-3 py-1 rounded-full">
                    <Star size={14} className="mr-1.5 fill-current" />
                    <span>{(user.points ?? 0).toLocaleString()} คะแนน</span>
                  </div>
                </div>
                <div className="mt-6 text-base text-gray-700 bg-gray-100 p-4 rounded-lg space-y-2">
                  <p><strong>อายุ:</strong> {user.age} ปี</p>
                  <p><strong>เพศ:</strong> {user.gender}</p>
                  <p><strong>เบอร์โทร:</strong> {user.phone_number}</p>
                </div>
                <button 
                  onClick={() => {
                    setShowProfileDrawer(false);
                    setShowPdpaModal(true);
                  }} 
                  className="w-full text-left text-primary mt-6 p-2 rounded hover:bg-gray-100 font-semibold"
                >
                  ข้อกำหนดและเงื่อนไข
                </button>
              </div>
              <div className="flex-shrink-0 pb-4">
                <button 
                  onClick={handleLogout} 
                  className="w-full bg-accent text-white font-bold py-3 rounded-lg hover:opacity-90 transition-opacity flex items-center justify-center"
                >
                  <LogOut size={18} className="mr-2"/>
                  ออกจากระบบ
                </button>
              </div>
            </div>
          )}
        </div>

      {showPdpaModal && (
        <Modal onClose={() => setShowPdpaModal(false)}>
          <div className="p-2">
            <h3 className="text-xl font-bold mb-4 text-center">ข้อกำหนดและเงื่อนไข</h3>
            <div className="max-h-60 overflow-y-auto text-base text-gray-600 space-y-3 pr-2 text-justify">
                <p><strong>นโยบายความเป็นส่วนตัว (PDPA)</strong></p>
                <p>แอปพลิเคชันนี้ให้ความสำคัญกับการคุ้มครองข้อมูลส่วนบุคคลของคุณ เราจะเก็บรวบรวมข้อมูลเท่าที่จำเป็น เช่น ชื่อ, เบอร์โทรศัพท์, อายุ, และเพศ เพื่อใช้ในการยืนยันตัวตน, สะสมคะแนน, และแลกของรางวัลเท่านั้น</p>
                <p>เราจะไม่เปิดเผยข้อมูลของคุณแก่บุคคลภายนอกโดยไม่ได้รับความยินยอมจากคุณ ยกเว้นในกรณีที่กฎหมายกำหนด</p>

            </div>
            <button onClick={() => setShowPdpaModal(false)} className="mt-6 w-full px-4 py-2 bg-primary text-white font-semibold rounded-lg hover:opacity-90">
                ปิด
            </button>
          </div>
        </Modal>
      )}

      {showLogoutConfirm && (
        <Modal onClose={() => setShowLogoutConfirm(false)}>
            <h3 className="text-xl font-bold mb-4 text-center">ยืนยันการออกจากระบบ</h3>
            <p className="mb-6 text-center text-gray-600">
                คุณต้องการออกจากระบบใช่หรือไม่?
            </p>
            <div className="flex justify-center space-x-4">
                <button onClick={() => setShowLogoutConfirm(false)} className="px-6 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 font-semibold">ยกเลิก</button>
                <button onClick={confirmLogout} className="px-6 py-2 bg-accent text-white rounded-lg hover:opacity-90 font-semibold">ออกจากระบบ</button>
            </div>
        </Modal>
      )}
    </div>
  );
};

export default MainPage;