
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LogOut, ArrowLeft } from 'lucide-react';
import Modal from './Modal';

interface AdminHeaderProps {
  title: string;
  showBack?: boolean;
  backPath?: string;
}

const AdminHeader: React.FC<AdminHeaderProps> = ({ title, showBack = false, backPath = '/admin/dashboard' }) => {
    const { adminLogout } = useAuth();
    const navigate = useNavigate();
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    const handleLogout = () => {
        setShowLogoutConfirm(true);
    };

    const confirmLogout = () => {
        adminLogout();
        navigate('/admin/login');
    };

    return (
        <>
            <header className="bg-gray-800 text-white p-4 shadow-md sticky top-0 z-10 flex justify-between items-center">
                <div className="flex items-center">
                    {showBack && (
                        <button onClick={() => navigate(backPath)} className="mr-4 p-2 rounded-full hover:bg-gray-700 transition">
                            <ArrowLeft size={20} />
                        </button>
                    )}
                    <h1 className="text-xl font-semibold">{title}</h1>
                </div>
                <button onClick={handleLogout} className="p-2 rounded-full hover:bg-gray-700 transition">
                    <LogOut size={20} />
                </button>
            </header>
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
        </>
    );
};

export default AdminHeader;
