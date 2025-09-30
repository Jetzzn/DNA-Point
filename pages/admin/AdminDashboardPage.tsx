

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { QrCode, History, Award } from 'lucide-react';
import AdminHeader from '../../components/AdminHeader';
import { useAuth } from '../../hooks/useAuth';

const ZONES = [
  { id: 1, name: 'THAI POP'},
  { id: 2, name: 'SIAM STYLE'},
  { id: 3, name: 'WORK & PLAY'},
  { id: 4, name: 'THAI TASTE'},
  { id: 5, name: 'LIFE STYLE & FAMILY'},
  { id: 6, name: 'Register'},
];

const AdminDashboardPage: React.FC = () => {
    const navigate = useNavigate();
    const { admin } = useAuth();
    
    const adminZoneName = admin ? ZONES.find(z => z.id === admin.zone_id)?.name : '';


    return (
        <div className="flex flex-col h-screen bg-gray-50">
            <AdminHeader title="หน้าหลักแอดมิน" />
            <div className="flex-grow flex flex-col items-center p-6 space-y-4 pt-8 overflow-y-auto">
                 <p className="text-xl text-gray-600 mb-4">ประจำโซน: <span className="font-bold text-primary">{adminZoneName}</span></p>

                <button
                    onClick={() => navigate('/admin/scan')}
                    className="w-full max-w-sm bg-primary text-white font-bold py-5 px-4 rounded-xl shadow-lg hover:opacity-90 transition duration-300 flex items-center justify-center text-lg"
                >
                    <QrCode className="mr-4" size={28} />
                    สแกน QR Code รางวัล
                </button>
                <button
                    onClick={() => navigate('/admin/history')}
                    className="w-full max-w-sm bg-secondary text-white font-bold py-5 px-4 rounded-xl shadow-lg hover:opacity-90 transition duration-300 flex items-center justify-center text-lg"
                >
                    <History className="mr-4" size={28} />
                    ประวัติการแลกกิจกรรม
                </button>
                <button
                    onClick={() => navigate('/admin/rewards')}
                    className="w-full max-w-sm bg-indigo-600 text-white font-bold py-5 px-4 rounded-xl shadow-lg hover:bg-indigo-700 transition duration-300 flex items-center justify-center text-lg"
                >
                    <Award className="mr-4" size={28} />
                    สถิติของรางวัล
                </button>
            </div>
        </div>
    );
};

export default AdminDashboardPage;