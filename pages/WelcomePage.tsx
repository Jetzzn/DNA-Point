
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, UserCog, Store } from 'lucide-react';

const WelcomePage: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="flex flex-col items-center justify-center h-screen bg-gray-50 p-6">
            
            <h1 className="text-3xl font-bold text-primary mb-4 text-center mt-8">ยินดีต้อนรับสู่ระบบสะสมแต้ม</h1>
            <p className="text-gray-600 mb-12 text-center">กรุณาเลือกประเภทผู้ใช้งาน</p>
            
            <div className="w-full max-w-sm space-y-4">
                <button
                    onClick={() => navigate('/login')}
                    className="w-full bg-primary text-white font-bold py-4 px-4 rounded-lg shadow-lg hover:opacity-90 transition duration-300 flex items-center justify-center text-lg"
                >
                    <Users className="mr-3" size={24} />
                    สำหรับลูกค้า
                </button>
                <button
                    onClick={() => navigate('/merchant/login')}
                    className="w-full bg-secondary text-white font-bold py-4 px-4 rounded-lg shadow-lg hover:opacity-90 transition duration-300 flex items-center justify-center text-lg"
                >
                    <Store className="mr-3" size={24} />
                    สำหรับร้านค้า
                </button>
                <button
                    onClick={() => navigate('/admin/login')}
                    className="w-full bg-gray-700 text-white font-bold py-4 px-4 rounded-lg shadow-lg hover:bg-gray-800 transition duration-300 flex items-center justify-center text-lg"
                >
                    <UserCog className="mr-3" size={24} />
                    สำหรับแอดมิน
                </button>
            </div>
            
            <p className="text-base text-gray-400 mt-20 text-center">สแกน QR Code เพื่อสะสมแต้ม</p>
        </div>
    );
};

export default WelcomePage;
