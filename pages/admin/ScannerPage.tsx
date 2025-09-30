


import React, { useState, useRef } from 'react';
import { supabase } from '../../services/supabaseService';
import type { RedemptionDetails } from '../../types';
import QrScanner, { type QrScannerHandles } from '../../components/QrScanner';
import AdminHeader from '../../components/AdminHeader';
import Modal from '../../components/Modal';
import Spinner from '../../components/Spinner';
import { useAuth } from '../../hooks/useAuth';
import type { CameraDevice } from 'html5-qrcode';
import { RefreshCw } from 'lucide-react';


const ZONES: { [key: number]: string } = {
  1: 'THAI POP',
  2: 'SIAM STYLE',
  3: 'WORK & PLAY',
  4: 'THAI TASTE',
  5: 'LIFE STYLE & FAMILY',
  6: 'Register',
};


const ScannerPage: React.FC = () => {
    const { admin } = useAuth();
    const [scanResult, setScanResult] = useState<{ success: boolean; message: string; redemption?: RedemptionDetails } | null>(null);
    const [isScanning, setIsScanning] = useState(true);
    const [redemptionToConfirm, setRedemptionToConfirm] = useState<RedemptionDetails | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const scannerRef = useRef<QrScannerHandles>(null);
    const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
    
    const getZoneName = (zoneId?: number) => {
        if (!zoneId) return 'ไม่ระบุโซน';
        return ZONES[zoneId] || `โซน ${zoneId}`;
    }

    const handleScanSuccess = async (decodedText: string) => {
        if (!isScanning) return;

        setIsScanning(false);
        setIsLoading(true);

        let redemptionId: string;
        try {
            const qrData = JSON.parse(decodedText);
            if (qrData && qrData.redemptionId) {
                redemptionId = qrData.redemptionId;
            } else {
                throw new Error('Invalid QR Data format');
            }
        } catch (e) {
            // Fallback for old QR codes that only contain the ID
            redemptionId = decodedText;
        }

        const details = await supabase.getRedemptionDetails(redemptionId);

        if (details && admin && details.rewards?.zone_id !== admin.zone_id) {
            setIsLoading(false);
            setScanResult({
                success: false,
                message: `QR Code สำหรับโซนอื่น (${getZoneName(details.rewards.zone_id)})`
            });
            return;
        }
        
        setIsLoading(false);

        if (!details) {
            setScanResult({ success: false, message: 'ไม่พบ QR Code นี้ในระบบ' });
            return;
        }

        if (details.is_claimed) {
            setScanResult({ success: false, message: 'QR Code นี้ถูกใช้งานไปแล้ว', redemption: details });
            return;
        }

        setRedemptionToConfirm(details);
    };

    const handleConfirmClaim = async () => {
        if (!redemptionToConfirm) return;

        setIsLoading(true);
        const claimResult = await supabase.claimRedemption(redemptionToConfirm.id);
        
        setRedemptionToConfirm(null); // Close confirmation modal
        setScanResult({
            success: claimResult.success,
            message: claimResult.message,
            redemption: {
                ...redemptionToConfirm,
                ...claimResult.redemption
            }
        });
        setIsLoading(false);
    };
    
    const resetScanner = () => {
      setScanResult(null);
      setRedemptionToConfirm(null);
      setIsLoading(false);
      setIsScanning(true);
    }

    const cancelConfirmation = () => {
        setRedemptionToConfirm(null);
        setIsScanning(true);
    }

    return (
        <div className="flex flex-col min-h-screen bg-white">
            <AdminHeader title="สแกน QR Code" showBack={true} />
            
            <main className="flex-grow flex flex-col items-center justify-center p-4">
              {isScanning && (
                 <div className="w-full max-w-sm text-center">
                    <div className="aspect-square rounded-lg overflow-hidden shadow-lg border-2 border-gray-200">
                        <QrScanner 
                            ref={scannerRef}
                            onScanSuccess={handleScanSuccess} 
                            onScanFailure={(error) => { /* console.warn(`QR error = ${error}`) */ }}
                            onCamerasFound={(cameras: CameraDevice[]) => setHasMultipleCameras(cameras.length > 1)}
                        />
                    </div>
                    <p className="text-gray-600 mt-4">วาง QR Code ให้อยู่ในกรอบเพื่อสแกน</p>
                    {hasMultipleCameras && (
                        <button
                          onClick={() => scannerRef.current?.switchCamera()}
                          className="mt-4 bg-white text-gray-700 font-semibold py-3 px-5 rounded-lg hover:bg-gray-100 transition-all z-10 flex items-center justify-center text-md border border-gray-200 shadow-sm mx-auto"
                          aria-label="Switch camera"
                        >
                          <RefreshCw size={18} className="mr-2" />
                          <span>สลับกล้อง</span>
                        </button>
                    )}
                </div>
              )}
              {isLoading && !redemptionToConfirm && <Spinner />}
            </main>

            {redemptionToConfirm && (
                <Modal onClose={cancelConfirmation}>
                    <div className="text-center p-2">
                        <h3 className="text-2xl font-bold mb-4 text-gray-800">ยืนยันการใช้สิทธิ์</h3>
                        <div className="text-left bg-gray-100 p-4 rounded-lg space-y-2 mb-6 border">
                            <p><strong>ลูกค้า:</strong> {redemptionToConfirm.user?.full_name || 'N/A'}</p>
                            <p><strong>รางวัล:</strong> {redemptionToConfirm.reward_name}</p>
                            <p><strong>โซน:</strong> {getZoneName(redemptionToConfirm.rewards?.zone_id)}</p>
                        </div>
                        <div className="flex justify-center space-x-4">
                            <button onClick={cancelConfirmation} disabled={isLoading} className="px-8 py-3 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 font-semibold disabled:opacity-50">
                                ยกเลิก
                            </button>
                            <button onClick={handleConfirmClaim} disabled={isLoading} className="px-8 py-3 bg-primary text-white rounded-lg hover:bg-indigo-700 font-semibold disabled:opacity-50 flex items-center justify-center">
                                {isLoading ? <div className="w-6 h-6 border-2 border-t-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'ยืนยัน'}
                            </button>
                        </div>
                    </div>
                </Modal>
            )}

            {scanResult && (
                <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center z-30 p-6">
                    <div className={`text-center p-8 rounded-lg max-w-sm w-full text-white ${scanResult.success ? 'bg-green-600' : 'bg-red-600'}`}>
                        <h2 className="text-2xl font-bold mb-4">{scanResult.message}</h2>
                        {scanResult.redemption && (
                          <div className="text-left bg-white/20 p-4 rounded-md space-y-1">
                            <p><strong>ลูกค้า:</strong> {scanResult.redemption.user?.full_name || 'N/A'}</p>
                            <p><strong>รางวัล:</strong> {scanResult.redemption.reward_name}</p>
                            <p><strong>โซน:</strong> {getZoneName(scanResult.redemption.rewards?.zone_id)}</p>
                            <p><strong>ใช้แต้ม:</strong> {scanResult.redemption.points_spent} คะแนน</p>
                          </div>
                        )}
                        <button onClick={resetScanner} className="mt-8 w-full bg-white text-black font-bold py-3 px-4 rounded-lg">
                            สแกนอีกครั้ง
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ScannerPage;