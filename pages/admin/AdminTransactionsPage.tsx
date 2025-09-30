
import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabaseService';
import type { Transaction } from '../../types';
import Spinner from '../../components/Spinner';
import AdminHeader from '../../components/AdminHeader';
import { CheckCircle, XCircle } from 'lucide-react';

const AdminTransactionsPage: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTransactions = async () => {
      setIsLoading(true);
      const data = await supabase.getTransactions();
      setTransactions(data);
      setIsLoading(false);
    };
    fetchTransactions();
  }, []);

  const formatDate = (dateString: string) => new Date(dateString).toLocaleString('th-TH');

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <AdminHeader title="ประวัติ Transaction" showBack={true} />
      <main className="flex-grow p-4">
        {isLoading ? (
          <div className="flex justify-center items-center h-full pt-20"><Spinner /></div>
        ) : transactions.length === 0 ? (
          <p className="text-center text-gray-500 mt-8">ยังไม่มีข้อมูล Transaction</p>
        ) : (
          <div className="space-y-3">
            {transactions.map(item => (
              <div key={item.id} className="bg-white p-4 rounded-lg shadow-sm border">
                <div className="flex justify-between items-start">
                    <div>
                        <p className="font-bold text-lg text-gray-800">
                            ยอดเงิน: {(item.purchase_amount ?? 0).toLocaleString('th-TH', { style: 'currency', currency: 'THB' })}
                        </p>
                         <p className="text-sm font-semibold text-primary">
                            ได้รับ: {item.points_awarded} คะแนน
                        </p>
                    </div>
                    <div className={`flex items-center text-sm font-bold px-2 py-1 rounded-full ${item.claimed_by_user_id ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                        {item.claimed_by_user_id ? <CheckCircle size={14} className="mr-1" /> : <XCircle size={14} className="mr-1" />}
                        {item.claimed_by_user_id ? 'รับแล้ว' : 'ยังไม่ถูกรับ'}
                    </div>
                </div>
                <div className="mt-2 pt-2 border-t text-base text-gray-600 space-y-1">
                    <p><span className="font-semibold">ร้านค้า:</span> {item.merchants?.username || 'N/A'}</p>
                    <p><span className="font-semibold">สร้างเมื่อ:</span> {formatDate(item.created_at)}</p>
                    {item.claimed_by_user_id && (
                        <>
                         <p><span className="font-semibold">รับโดย:</span> {item.user?.full_name || 'N/A'}</p>
                         <p><span className="font-semibold">วันที่รับ:</span> {item.claimed_at ? formatDate(item.claimed_at) : 'N/A'}</p>
                        </>
                    )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminTransactionsPage;