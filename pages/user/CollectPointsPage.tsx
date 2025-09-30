

import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../services/supabaseService';
import { useAuth } from '../../hooks/useAuth';
import QrScanner, { type QrScannerHandles } from '../../components/QrScanner';
import { ArrowLeft, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import type { CameraDevice } from 'html5-qrcode';

const CollectPointsPage: React.FC = () => {
    const [scanResult, setScanResult] = useState<{ success: boolean; message: string } | null>(null);
    const [isScanning, setIsScanning] = useState(true);
    const { user, updateUser } = useAuth();
    const navigate = useNavigate();
    const scannerRef = useRef<QrScannerHandles>(null);
    const [hasMultipleCameras, setHasMultipleCameras] = useState(false);


    const handleScanSuccess = async (decodedText: string) => {
        if (isScanning && user) {
            setIsScanning(false);
            try {
                // The decoded text should be the transaction UUID
                const transactionId = decodedText;
                
                const result = await supabase.claimPointsFromTransaction(user.id, transactionId);
                
                if (result.success && result.pointsAwarded) {
                    updateUser({ ...user, points: user.points + result.pointsAwarded });
                }
                
                setScanResult({ success: result.success, message: result.message });

            } catch (error) {
                setScanResult({ success: false, message: 'QR Code ไม่ถูกต้องหรือเกิดข้อผิดพลาด' });
            }
        }
    };
    
    const goBack = () => {
      navigate('/app/main');
    }

    return (
        <div className="flex flex-col min-h-screen bg-white">
            <header className="bg-gray-800 text-white p-4 shadow-md sticky top-0 z-20 flex items-center">
                <button onClick={goBack} className="mr-4 p-2 rounded-full hover:bg-gray-700 transition">
                    <ArrowLeft size={20} />
                </button>
                <h1 className="text-xl font-semibold">สแกนเพื่อสะสมคะแนน</h1>
            </header>
            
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
            </main>

            {scanResult && (
                <div className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center z-30 p-6">
                    <div className={`text-center p-8 rounded-lg max-w-sm w-full text-white ${scanResult.success ? 'bg-green-600' : 'bg-red-600'}`}>
                        {scanResult.success ? <CheckCircle size={48} className="mx-auto mb-4" /> : <XCircle size={48} className="mx-auto mb-4" />}
                        <h2 className="text-2xl font-bold mb-4">{scanResult.message}</h2>
                        <button onClick={goBack} className="mt-8 w-full bg-white text-black font-bold py-3 px-4 rounded-lg">
                            กลับไปหน้าหลัก
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CollectPointsPage;
