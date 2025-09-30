

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../../components/Modal';

const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [pdpa, setPdpa] = useState(false);
  const [showPdpaModal, setShowPdpaModal] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleFullNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Allow Thai, English letters, and spaces
    const value = e.target.value.replace(/[^a-zA-Z\u0E00-\u0E7F ]/g, '');
    setFullName(value);
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ''); // Allow only digits
    if (value.length <= 10) {
      setPhone(value);
    }
  };

  const handleAgeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ''); // Allow only digits
    if (value.length <= 2) {
      setAge(value);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || !phone || !age || !gender) {
      setError('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }
    
    if (!/^\d{10}$/.test(phone)) {
      setError('กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (10 หลัก)');
      return;
    }

    if (!/^\d{2}$/.test(age)) {
        setError('กรุณากรอกอายุเป็นตัวเลข 2 หลัก');
        return;
    }

    if (!pdpa) {
      setError('กรุณายอมรับเงื่อนไข PDPA');
      return;
    }

    const personalData = {
      full_name: fullName.trim(),
      phone_number: phone,
      age: parseInt(age, 10),
      gender: gender,
    };

    navigate('/post-register-survey', { state: { personalData } });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white p-6">
      <div className="w-full max-w-sm">
        <img src="http://in2it-service.com/DNA/dna-logo.png" alt="Logo" className="h-20 w-auto mx-auto mb-8" />
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <input 
            type="text" 
            value={fullName} 
            onChange={handleFullNameChange} 
            placeholder="ชื่อ-นามสกุล" 
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary transition" 
            required 
          />
          <input 
            type="tel" 
            value={phone} 
            onChange={handlePhoneChange} 
            placeholder="เบอร์โทรศัพท์" 
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary transition"
            pattern="\d{10}"
            title="กรุณากรอกเบอร์โทรศัพท์ 10 หลัก"
            required
          />
          <input 
            type="tel" 
            value={age} 
            onChange={handleAgeChange} 
            placeholder="อายุ" 
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary transition"
            pattern="\d{2}"
            title="กรุณากรอกอายุเป็นตัวเลข 2 หลัก"
            required
          />
          <select 
            value={gender} 
            onChange={(e) => setGender(e.target.value)} 
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary transition bg-white appearance-none" 
            required
          >
            <option value="">เพศ</option>
            <option value="ชาย">ชาย</option>
            <option value="หญิง">หญิง</option>
            <option value="อื่นๆ">อื่นๆ</option>
          </select>
          
          <div className="flex items-start space-x-3">
            <input
              type="checkbox"
              id="pdpa-checkbox"
              checked={pdpa}
              onChange={() => setPdpa(!pdpa)}
              className="h-5 w-5 text-primary rounded border-gray-300 focus:ring-primary mt-1 flex-shrink-0"
              required
            />
            <label htmlFor="pdpa-checkbox" className="text-base text-gray-600">
              ข้าพเจ้ายอมรับ
              <span
                onClick={(e) => { e.preventDefault(); setShowPdpaModal(true); }}
                className="text-primary hover:underline cursor-pointer ml-1"
              >
                ข้อตกลงและเงื่อนไข PDPA
              </span>
            </label>
          </div>

          {error && <p className="text-red-500 text-base text-center">{error}</p>}
          
          <button type="submit" className="w-full bg-primary text-white font-bold py-3 px-4 rounded-lg hover:opacity-90 disabled:opacity-50 transition duration-300">
            ต่อไป
          </button>
        </form>
         <p className="text-center mt-6 text-base">
          มีบัญชีอยู่แล้ว?{' '}
          <span onClick={() => navigate('/login')} className="font-semibold text-primary hover:underline cursor-pointer">
            เข้าสู่ระบบ
          </span>
        </p>
      </div>

      {showPdpaModal && (
        <Modal onClose={() => setShowPdpaModal(false)}>
          <div className="p-2">
            <h3 className="text-xl font-bold mb-4 text-center">ข้อกำหนดและเงื่อนไข</h3>
            <div className="max-h-60 overflow-y-auto text-base text-gray-600 space-y-3 pr-2 text-justify">
                <p><strong>นโยบายความเป็นส่วนตัว (PDPA)</strong></p>
                <p>แอปพลิเคชันนี้ให้ความสำคัญกับการคุ้มครองข้อมูลส่วนบุคคลของคุณ เราจะเก็บรวบรวมข้อมูลเท่าที่จำเป็น เช่น ชื่อ, เบอร์โทรศัพท์, อายุ, และเพศ เพื่อใช้ในการยืนยันตัวตน, สะสมคะแนน, และแลกของรางวัลเท่านั้น</p>
                <p>เราจะไม่เปิดเผยข้อมูลของคุณแก่บุคคลภายนอกโดยไม่ได้รับความยินยอมจากคุณ ยกเว้นในกรณีที่กฎหมายกำหนด</p>
          
            </div>
            <button onClick={() => setShowPdpaModal(false)} className="mt-6 w-full px-4 py-2 bg-primary text-white font-semibold rounded-lg hover:opacity-90">
                ปิด
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default RegisterPage;