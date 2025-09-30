
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { supabase, supabaseClient } from '../../services/supabaseService';
import type { Transaction } from '../../types';
import { useNavigate } from 'react-router-dom';
import { LogOut, QrCode, CheckCircle, XCircle, History } from 'lucide-react';
import Modal from '../../components/Modal';
import { QRCodeSVG } from 'qrcode.react';
import Spinner from '../../components/Spinner';

const MerchantDashboardPage: React.FC = () => {
    const { merchant, merchantLogout } = useAuth();
    const navigate = useNavigate();
    const [amount, setAmount] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [generatedTransaction, setGeneratedTransaction] = useState<Transaction | null>(null);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [showClaimSuccessModal, setShowClaimSuccessModal] = useState(false);
    const [claimedTransaction, setClaimedTransaction] = useState<Transaction | null>(null);

    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const transactionsRef = useRef<Transaction[]>([]);
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);
    const [showHistory, setShowHistory] = useState(false);

    const fetchMerchantTransactions = useCallback(async () => {
        if (!merchant) return;
        setIsHistoryLoading(true);
        const data = await supabase.getTransactionsByMerchantId(merchant.id);
        setTransactions(data);
        transactionsRef.current = data; // Keep ref in sync with state
        setIsHistoryLoading(false);
    }, [merchant]);

    useEffect(() => {
        fetchMerchantTransactions();
    }, [fetchMerchantTransactions]);

    useEffect(() => {
        if (!merchant) return;

        const channel = supabaseClient
            .channel(`merchant-transactions-${merchant.id}`)
            .on<Transaction>(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'transactions',
                    filter: `merchant_id=eq.${merchant.id}`,
                },
                (payload) => {
                    const newRecord = payload.new;
                    // Use ref to get the current list to avoid stale closure
                    const existingTransaction = transactionsRef.current.find(t => t.id === newRecord.id);

                    // Check if the transaction was just claimed (from unclaimed to claimed)
                    if (existingTransaction && existingTransaction.claimed_by_user_id === null && newRecord.claimed_by_user_id !== null) {
                       if (newRecord.points_awarded > 0) {
                            setClaimedTransaction(newRecord);
                            setShowClaimSuccessModal(true);
                       }
                       // Refresh the list to show the new status for all cases
                       fetchMerchantTransactions();
                    }
                }
            )
            .subscribe();

        return () => {
            supabaseClient.removeChannel(channel);
        };
    }, [merchant, fetchMerchantTransactions]);


    const handleLogout = () => {
        setShowLogoutConfirm(true);
    };

    const confirmLogout = () => {
        merchantLogout();
        navigate('/merchant/login');
    };

    const handleGenerateQr = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const purchaseAmount = parseFloat(amount);
        if (isNaN(purchaseAmount) || purchaseAmount <= 0) {
            setError('กรุณาใส่ยอดเงินที่ถูกต้อง');
            return;
        }
        if (!merchant) {
            setError('ไม่พบข้อมูลร้านค้า');
            return;
        }

        setIsLoading(true);
        const transaction = await supabase.createTransaction(merchant.id, merchant.username, purchaseAmount);
        setIsLoading(false);
        
        if (transaction) {
            fetchMerchantTransactions(); // Refresh list
            setAmount(''); // Clear input for both cases
            setGeneratedTransaction(transaction);
        } else {
            setError('เกิดข้อผิดพลาดในการสร้าง QR Code');
        }
    };

    const closeQrModal = () => {
        setGeneratedTransaction(null);
        setAmount('');
    }
    
    const handleCloseSuccessAndQrModals = () => {
        setShowClaimSuccessModal(false);
        setGeneratedTransaction(null); // This closes the main QR modal
        setClaimedTransaction(null); // Reset for next time
        setAmount(''); // Reset input field
    };

    const formatDate = (dateString: string | null) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleString('th-TH');
    }

    return (
        <div className="flex flex-col min-h-screen bg-gray-50">
            <header className="bg-secondary text-white p-4 shadow-md sticky top-0 z-10 flex justify-between items-center">
                <h1 className="text-xl font-semibold">ร้านค้า: {merchant?.username}</h1>
                <button onClick={handleLogout} className="p-2 rounded-full hover:opacity-90 transition">
                    <LogOut size={20} />
                </button>
            </header>
            <main className="flex-grow flex flex-col items-center p-6">
                <img src="http://in2it-service.com/DNA/dna-logo.png" alt="IN2IT Logo" className="h-20 w-auto mb-6" />
                <div className="w-full max-w-sm bg-white p-8 rounded-xl shadow-lg border">
                    <h2 className="text-2xl font-bold text-center text-gray-800 mb-2">สร้าง QR Code สะสมแต้ม</h2>
                    <p className="text-center text-gray-500 mb-8">กรอกยอดเงินของลูกค้าเพื่อสร้างโค้ด</p>
                    <form onSubmit={handleGenerateQr} className="space-y-4">
                         <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-semibold">฿</span>
                            <input
                            type="number"
                            step="0.01"
                            value={amount}
                            onChange={(e) => {
                                setAmount(e.target.value);
                                setError('');
                            }}
                            placeholder="ยอดเงิน (บาท)"
                            className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-secondary focus:border-secondary transition text-lg text-center"
                            />
                        </div>
                        <div className="h-5 text-center">
                           {error && <p className="text-red-500 text-sm">{error}</p>}
                        </div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-secondary text-white font-bold py-3 px-4 rounded-lg hover:opacity-90 disabled:opacity-50 transition duration-300 flex items-center justify-center text-lg"
                        >
                            {isLoading ? (
                                <div className="w-6 h-6 border-2 border-t-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                                <>
                                <QrCode className="mr-2" size={22} />
                                สร้าง QR Code
                                </>
                            )}
                        </button>
                    </form>
                </div>
                
                <div className="w-full max-w-sm mt-10">
                     <button
                        onClick={() => setShowHistory(prev => !prev)}
                        className="w-full bg-white text-gray-700 font-semibold py-3 px-4 rounded-lg hover:bg-gray-50 transition duration-300 flex items-center justify-center text-md border border-gray-200 shadow-sm"
                        aria-expanded={showHistory}
                    >
                        <History className="mr-2" size={20} />
                        {showHistory ? 'ซ่อนประวัติ' : 'ดูประวัติ Transaction ล่าสุด'}
                    </button>

                    <div className={`transition-all duration-500 ease-in-out overflow-hidden ${showHistory ? 'max-h-[60vh] mt-4' : 'max-h-0'}`}>
                        {isHistoryLoading ? (
                            <div className="flex justify-center pt-8"><Spinner /></div>
                        ) : transactions.length === 0 ? (
                            <p className="text-center text-gray-500 pt-4 bg-white rounded-lg p-6 border">ยังไม่มีประวัติการสร้าง QR Code</p>
                        ) : (
                            <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-2 pb-4">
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
                                            {item.claimed_by_user_id ? (
                                                item.points_awarded > 0 ? (
                                                    <div className="flex items-center text-sm font-bold px-2 py-1 rounded-full bg-green-100 text-green-800">
                                                        <CheckCircle size={14} className="mr-1" />
                                                        รับแล้ว
                                                    </div>
                                                ) : (
                                                     <div className="flex items-center text-sm font-bold px-2 py-1 rounded-full bg-gray-200 text-gray-600">
                                                        <CheckCircle size={14} className="mr-1" />
                                                        รับแล้ว (ไม่มีคะแนน)
                                                    </div>
                                                )
                                            ) : (
                                                 item.points_awarded > 0 ? (
                                                    <div className="flex items-center text-sm font-bold px-2 py-1 rounded-full bg-yellow-100 text-yellow-800">
                                                        <XCircle size={14} className="mr-1" />
                                                        ยังไม่ถูกรับ
                                                    </div>
                                                 ) : (
                                                     <div className="flex items-center text-sm font-bold px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                                                        ไม่มีคะแนน
                                                    </div>
                                                 )
                                            )}
                                        </div>
                                        <div className="mt-2 pt-2 border-t text-base text-gray-600 space-y-1">
                                            <p><span className="font-semibold">สร้างเมื่อ:</span> {formatDate(item.created_at)}</p>
                                            {item.claimed_by_user_id && (
                                                <>
                                                <p><span className="font-semibold">รับโดย:</span> {item.user?.full_name || 'N/A'}</p>
                                                <p><span className="font-semibold">วันที่รับ:</span> {formatDate(item.claimed_at)}</p>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

            </main>

            {generatedTransaction && (
                <Modal onClose={closeQrModal}>
                    <div className="text-center p-4">
                        <h3 className="text-xl font-bold mb-4">
                            ลูกค้าได้รับ {generatedTransaction.points_awarded} คะแนน
                        </h3>
                        {generatedTransaction.points_awarded > 0 && (
                             <div className="p-4 bg-white inline-block border-2 rounded-lg">
                                <QRCodeSVG value={generatedTransaction.id} size={220} />
                            </div>
                        )}
                        <p className="text-gray-600 mt-3">
                            ยอดเงิน: {(generatedTransaction.purchase_amount ?? 0).toLocaleString('th-TH', { style: 'currency', currency: 'THB' })}
                        </p>
                        {generatedTransaction.points_awarded > 0 ? (
                            <p className="text-sm text-gray-400 mt-2">QR Code นี้สามารถใช้ได้เพียงครั้งเดียว</p>
                        ) : (
                             <p className="text-sm text-gray-400 mt-2">ยอดเงินไม่ถึง 100 บาทจึงไม่ได้รับคะแนน</p>
                        )}
                         <button onClick={closeQrModal} className="mt-6 w-full px-4 py-3 bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-800">
                            สร้างรายการใหม่
                        </button>
                    </div>
                </Modal>
            )}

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

            {showClaimSuccessModal && claimedTransaction && (
                <Modal onClose={handleCloseSuccessAndQrModals}>
                    <div className="text-center p-4">
                        <CheckCircle size={48} className="mx-auto mb-4 text-green-500" />
                        <h3 className="text-xl font-bold mb-2">รับคะแนนสำเร็จ!</h3>
                        <p className="text-gray-600">
                            ลูกค้าได้รับ {claimedTransaction.points_awarded} คะแนน
                        </p>
                        <button onClick={handleCloseSuccessAndQrModals} className="mt-6 w-full px-4 py-3 bg-gray-700 text-white font-semibold rounded-lg hover:bg-gray-800">
                            ปิด
                        </button>
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default MerchantDashboardPage;