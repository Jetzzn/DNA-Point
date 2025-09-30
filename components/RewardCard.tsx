import React from 'react';
import type { Reward } from '../types';
import { Star } from 'lucide-react';

interface RewardCardProps {
  reward: Reward;
  onClick: (reward: Reward) => void;
  zoneName: string;
  isRedeemed: boolean;
  isQuotaFull: boolean;
  canRedeem: boolean;
}

const RewardCard: React.FC<RewardCardProps> = ({ reward, onClick, zoneName, isRedeemed, isQuotaFull, canRedeem }) => {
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
    <div 
      className="bg-white rounded-xl shadow-md overflow-hidden flex border border-gray-100 cursor-pointer hover:shadow-lg transition-shadow h-[140px]"
      onClick={() => onClick(reward)}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${reward.name}`}
    >
      <img 
        src={reward.image_url} 
        alt={reward.name} 
        className="w-[104px] h-full object-cover flex-shrink-0" 
      />

      <div className="p-3 flex-grow flex flex-col justify-between">
        <div>
            <h3 className="font-bold text-gray-900 text-base leading-tight line-clamp-2 pr-2">{reward.name}</h3>
            <p className="text-gray-400 text-[12px] font-normal mt-1">
              {zoneName}
            </p>
        </div>
        
        <div className="flex items-end justify-between mt-2">
            <div>
                <div className="flex items-center text-yellow-500">
                    <Star size={16} fill="currentColor" className="mr-1" />
                    <span className="font-bold text-base text-gray-800">{(reward.points_required ?? 0).toLocaleString()}</span>
                </div>
                 {reward.quantity > 0 && (
                    <p className="text-sm text-gray-500 mt-0.5">
                        เหลือ {Math.max(0, reward.quantity - reward.redeemed_count)} สิทธิ์
                    </p>
                )}
            </div>
            <div
              className={`text-base font-bold py-2 px-4 rounded-lg transition-colors select-none ${isButtonDisabled ? 'bg-[#dddddd] text-white' : 'bg-secondary text-white'}`}
            >
              {buttonText}
            </div>
        </div>
      </div>
    </div>
  );
};

export default RewardCard;