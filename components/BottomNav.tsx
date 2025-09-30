
import React from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { Home, History, ScanLine } from 'lucide-react';

const BottomNav: React.FC = () => {
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center transition-colors duration-200 ${
      isActive ? 'text-primary' : 'text-gray-500'
    } h-full`;

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 z-10 shadow-[0_-1px_4px_rgba(0,0,0,0.05)]">
      <div className="flex justify-around items-center h-[50px]">
        <NavLink to="/app/main" end className={navLinkClass}>
          <Home size={22} />
          <span className="text-[12px] mt-0.5">หน้าหลัก</span>
        </NavLink>
        
        <div className="flex flex-col items-center" style={{ transform: 'translateY(-18px)' }}>
            <button
              onClick={() => navigate('/app/collect-points')}
              className="w-14 h-14 bg-primary rounded-full shadow-lg flex items-center justify-center text-white hover:opacity-90 transition"
              aria-label="สะสมคะแนน"
            >
              <ScanLine size={32} />
            </button>
            <span className="text-[12px] text-gray-700 mt-1">สะสมแต้ม</span>
        </div>

        <NavLink to="/app/history" className={navLinkClass}>
          <History size={22} />
          <span className="text-[12px] mt-0.5">ประวัติคะแนน</span>
        </NavLink>
      </div>
    </nav>
  );
};

export default BottomNav;
