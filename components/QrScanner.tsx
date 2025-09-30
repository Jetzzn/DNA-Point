import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import type { QrcodeSuccessCallback, QrcodeErrorCallback, CameraDevice } from 'html5-qrcode';

interface QrScannerProps {
  onScanSuccess: QrcodeSuccessCallback;
  onScanFailure?: QrcodeErrorCallback;
  onCamerasFound?: (cameras: CameraDevice[]) => void;
}

export interface QrScannerHandles {
  switchCamera: () => void;
}

const qrcodeRegionId = "html5qr-code-full-region";

const QrScanner = forwardRef<QrScannerHandles, QrScannerProps>(({ onScanSuccess, onScanFailure, onCamerasFound }, ref) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [activeCameraId, setActiveCameraId] = useState<string | null>(null);
  const isMounted = useRef(true);
  
  useImperativeHandle(ref, () => ({
    switchCamera: () => {
      if (cameras.length > 1 && activeCameraId) {
        const currentIndex = cameras.findIndex(c => c.id === activeCameraId);
        const nextIndex = (currentIndex + 1) % cameras.length;
        setActiveCameraId(cameras[nextIndex].id);
      }
    }
  }));

  // On mount, initialize the scanner and get available camera devices.
  useEffect(() => {
    isMounted.current = true;
    scannerRef.current = new Html5Qrcode(qrcodeRegionId, false /* verbose */);
    const scanner = scannerRef.current;

    Html5Qrcode.getCameras()
      .then(devices => {
        if (isMounted.current && devices && devices.length) {
          setCameras(devices);
          if (onCamerasFound) {
            onCamerasFound(devices);
          }
          // Prefer the back camera by default
          const backCamera = devices.find(d => d.label.toLowerCase().includes('back'));
          setActiveCameraId(backCamera?.id || devices[0].id);
        }
      })
      .catch(err => {
        console.error("Error getting camera devices:", err);
      });

    // Cleanup function to stop the scanner when the component unmounts.
    return () => {
      isMounted.current = false;
      if (scanner?.isScanning) {
        scanner.stop().catch(err => console.error("Failed to stop scanner on unmount", err));
      }
    };
  }, [onCamerasFound]);

  // This effect starts or restarts the scanner whenever the active camera ID changes.
  useEffect(() => {
    if (!activeCameraId || !scannerRef.current) {
      return;
    }

    const scanner = scannerRef.current;
    
    const config = {
      fps: 10,
      qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
        const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
        const qrboxSize = Math.floor(minEdge * 0.85);
        return { width: qrboxSize, height: qrboxSize };
      },
    };
    
    const startNewScan = () => {
        if (!isMounted.current) return;
        scanner.start(activeCameraId, config, onScanSuccess, onScanFailure).catch(err => {
            console.error("Failed to start scanner:", err);
            if (onScanFailure) {
                onScanFailure("ไม่สามารถเปิดกล้องได้", err as any);
            }
        });
    }
    
    if (scanner.isScanning) {
       scanner.stop().then(startNewScan).catch(err => console.error("Failed to stop scanner before switching cameras.", err));
    } else {
        startNewScan();
    }
  }, [activeCameraId, onScanSuccess, onScanFailure]);
  

  return (
    <div className="relative w-full h-full bg-gray-900">
      <div id={qrcodeRegionId} className="w-full h-full" />
    </div>
  );
});

export default QrScanner;