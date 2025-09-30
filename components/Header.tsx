
import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { LogOut, Star } from 'lucide-react';

const Header: React.FC = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <header className="bg-primary text-white p-4 shadow-md sticky top-0 z-10 flex justify-between items-center">
            <div>
                <h1 className="text-lg font-semibold">สวัสดี, {user?.full_name}</h1>
                <div className="flex items-center">
                    <Star className="text-yellow-400 mr-1" size={16} fill="currentColor" />
                    <p className="text-base">{(user?.points ?? 0).toLocaleString()} คะแนน</p>
                </div>
            </div>
            <button onClick={handleLogout} className="p-2 rounded-full hover:bg-indigo-500 transition">
                <LogOut size={20} />
            </button>
        </header>
    );
};

export default Header;
