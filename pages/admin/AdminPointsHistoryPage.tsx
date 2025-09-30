
import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabaseService';
import type { Transaction } from '../../types';
import Spinner from '../../components/Spinner';
import AdminHeader from '../../components/AdminHeader';

const AdminPointsHistoryPage: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTransactions = async () => {
      setIsLoading(true);
      const data = await supabase.getClaimedPointsTransactions();
      setTransactions(data);
      setIsLoading(false);
    };
    fetchTransactions();
  }, []);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('th-TH');
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <AdminHeader title="ประวัติการสะสมแต้ม" showBack={true} />
      <main className="flex-grow p-4">
        {isLoading ? (
          <div className="flex justify-center items-center h-full pt-20"><Spinner /></div>
        ) : transactions.length === 0 ? (
          <p className="text-center text-gray-500 mt-8">ยังไม่มีประวัติการสะสมแต้ม</p>
        ) : (
          <div className="space-y-3">
            {transactions.map(item => (
              <div key={item.id} className="bg-white p-4 rounded-lg shadow-sm border">
                <p className="font-bold text-lg text-green-600">
                  +{item.points_awarded} คะแนน
                </p>
                <p className="text-base text-gray-600">
                  <span className="font-semibold">ลูกค้า:</span> {item.user?.full_name || 'ไม่พบข้อมูล'}
                </p>
                <p className="text-base text-gray-600">
                  <span className="font-semibold">จากร้านค้า:</span> {item.merchants?.username || 'N/A'}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  <span className="font-semibold">ยอดซื้อ:</span> {(item.purchase_amount ?? 0).toLocaleString('th-TH', { style: 'currency', currency: 'THB' })}
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  <span className="font-semibold">วันที่รับ:</span> {formatDate(item.claimed_at)}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminPointsHistoryPage;