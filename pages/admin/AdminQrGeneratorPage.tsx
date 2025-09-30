
import React from 'react';
import AdminHeader from '../../components/AdminHeader';

const AdminQrGeneratorPage: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <AdminHeader title="Generate QR Code" showBack={true} />
      <main className="flex-grow flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-700">QR Code Generator</h2>
          <p className="text-gray-500 mt-2">This feature is under construction.</p>
        </div>
      </main>
    </div>
  );
};

export default AdminQrGeneratorPage;
