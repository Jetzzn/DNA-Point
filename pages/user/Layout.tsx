
import React from 'react';
import { Outlet } from 'react-router-dom';
import BottomNav from '../../components/BottomNav';

const Layout: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <main className="flex-grow overflow-y-auto pb-24">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
};

export default Layout;
