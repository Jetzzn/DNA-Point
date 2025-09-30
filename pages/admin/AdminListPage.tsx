import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabaseService';
import type { ZoneAdmin } from '../../types';
import Spinner from '../../components/Spinner';
import AdminHeader from '../../components/AdminHeader';
import { ShieldCheck } from 'lucide-react';

const ZONES: { [key: number]: string } = {
  1: 'THAI POP',
  2: 'SIAM STYLE',
  3: 'WORK & PLAY',
  4: 'THAI TASTE',
  5: 'LIFE STYLE & FAMILY',
  6: 'Register',
};

const AdminListPage: React.FC = () => {
  const [admins, setAdmins] = useState<ZoneAdmin[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAdmins = async () => {
      setIsLoading(true);
      const data = await supabase.getZoneAdmins();
      setAdmins(data);
      setIsLoading(false);
    };
    fetchAdmins();
  }, []);

  const getZoneName = (zoneId: number) => ZONES[zoneId] || `Zone ${zoneId}`;

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <AdminHeader title="รายชื่อแอดมิน" showBack={true} />
      <main className="flex-grow p-4">
        {isLoading ? (
          <div className="flex justify-center items-center h-full pt-20"><Spinner /></div>
        ) : admins.length === 0 ? (
          <p className="text-center text-gray-500 mt-8">ไม่พบข้อมูลแอดมิน</p>
        ) : (
          <div className="space-y-3">
            {admins.map((admin, index) => (
              <div key={index} className="bg-white p-4 rounded-lg shadow-sm border flex items-center">
                <div className="p-3 bg-primary/10 text-primary rounded-full mr-4">
                    <ShieldCheck size={24} />
                </div>
                <div>
                    <p className="font-bold text-lg text-gray-800">{admin.username}</p>
                    <p className="text-base text-gray-600">
                        <span className="font-semibold">โซน:</span> {getZoneName(admin.zone_id)}
                    </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminListPage;