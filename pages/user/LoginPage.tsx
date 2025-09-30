
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const LoginPage: React.FC = () => {
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (location.state?.registrationSuccess) {
      setSuccessMessage('ลงทะเบียนสำเร็จ! กรุณาเข้าสู่ระบบด้วยเบอร์โทรศัพท์ของคุณ');
      // Clear the state from history so the message doesn't reappear on back navigation
      window.history.replaceState({}, document.title)
    }
  }, [location.state]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ''); // Allow only digits
    if (value.length <= 10) {
      setPhone(value);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\d{10}$/.test(phone)) {
      setError('กรุณากรอกเบอร์โทรศัพท์ 10 หลักให้ถูกต้อง');
      return;
    }
    setIsLoading(true);
    try {
      const user = await login(phone);
      if (!user) {
        setError('ไม่พบเบอร์โทรศัพท์นี้ในระบบ');
      } else {
        navigate('/app/main');
      }
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center p-6"
      style={{ background: 'linear-gradient(135deg, rgba(230, 0, 138, 0.5), rgba(255, 67, 98, 0.5), rgba(255, 162, 0, 0.5), rgba(255, 184, 0, 0.5))' }}
    >
      <div className="w-full max-w-sm text-center bg-white p-8 rounded-2xl shadow-lg">
        <img src="http://in2it-service.com/DNA/dna-logo.png" alt="Logo" className="h-20 w-auto mx-auto mb-8" />
        
        {successMessage && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg relative mb-4" role="alert">
            <span className="block sm:inline">{successMessage}</span>
          </div>
        )}

        <p className="text-gray-800 font-semibold mb-6">กรอกเบอร์โทรศัพท์ที่ลงทะเบียน</p>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <input
            type="tel"
            value={phone}
            onChange={handlePhoneChange}
            placeholder="เบอร์โทรศัพท์"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary transition text-center"
            pattern="\d{10}"
            title="กรุณากรอกเบอร์โทรศัพท์ 10 หลัก"
            required
          />
          
          {error && <p className="text-red-500 text-base">{error}</p>}
          
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary text-white font-bold py-3 px-4 rounded-lg hover:opacity-90 disabled:opacity-50 transition duration-300"
          >
            {isLoading ? (
              <div className="w-6 h-6 border-2 border-t-2 border-white border-t-transparent rounded-full animate-spin mx-auto"></div>
            ) : (
              'ยืนยัน'
            )}
          </button>
        </form>
        <p className="text-center mt-6 text-base">
          ยังไม่มีบัญชี?{' '}
          <span onClick={() => navigate('/register')} className="font-semibold text-primary hover:underline cursor-pointer">
            ลงทะเบียน
          </span>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;