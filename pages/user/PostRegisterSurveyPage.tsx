

import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../../services/supabaseService';

const surveyQuestions = [
  {
    id: 'question_1',
    text: 'วัตถุประสงค์หลักในการท่องเที่ยวของคุณคืออะไร?',
    subtext: 'เลือกได้มากกว่า 1 ข้อ',
    options: ['พักผ่อนหย่อนใจ', 'ท่องเที่ยวเชิงธุรกิจ', 'เยี่ยมครอบครัว/เพื่อน', 'ผจญภัย/กิจกรรมท้าทาย', 'วัฒนธรรม/ประวัติศาสตร์']
  },
  {
    id: 'question_2',
    text: 'คุณชอบที่พักประเภทไหนมากที่สุด?',
    subtext: 'เลือกได้มากกว่า 1 ข้อ',
    options: ['โรงแรม', 'รีสอร์ท', 'โฮสเทล', 'บ้านพัก/Airbnb', 'บูทีคโฮเทล']
  },
  {
    id: 'question_3',
    text: 'ปกติแล้วคุณจองการเดินทางผ่านช่องทางใด?',
    subtext: 'เลือกได้มากกว่า 1 ข้อ',
    options: ['Online Travel Agency (Agoda, Booking.com)', 'จองตรงกับสายการบิน/โรงแรม', 'บริษัททัวร์', 'งานท่องเที่ยว', 'เพื่อน/คนรู้จักแนะนำ']
  },
  {
    id: 'question_4',
    text: 'ปัจจัยใดสำคัญที่สุดในการเลือกสถานที่ท่องเที่ยว?',
    subtext: 'เลือกได้มากกว่า 1 ข้อ',
    options: ['วัฒนธรรม/ประวัติศาสตร์', 'ธรรมชาติ/ทิวทัศน์', 'อาหารและเครื่องดื่ม', 'ค่าใช้จ่าย/งบประมาณ', 'กิจกรรมน่าสนใจ']
  },
  {
    id: 'question_5',
    text: 'ภูมิภาคใดที่คุณสนใจไปเที่ยวในครั้งต่อไปมากที่สุด?',
    subtext: 'เลือกได้มากกว่า 1 ข้อ',
    options: ['เอเชียตะวันออก (ญี่ปุ่น, เกาหลี)', 'เอเชียตะวันออกเฉียงใต้ (สิงคโปร์, เวียดนาม)', 'ยุโรป', 'อเมริกา', 'โอเชียเนีย (ออสเตรเลีย, นิวซีแลนด์)']
  }
];


const PostRegisterSurveyPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const personalData = location.state?.personalData;

  const [responses, setResponses] = useState<Record<string, string[]>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Redirect if personal data is not passed from registration
  React.useEffect(() => {
    if (!personalData) {
      navigate('/register');
    }
  }, [personalData, navigate]);

  const handleResponseChange = (questionId: string, option: string) => {
    setResponses(prev => {
        const currentAnswers = prev[questionId] || [];
        const newAnswers = currentAnswers.includes(option)
            ? currentAnswers.filter(a => a !== option)
            : [...currentAnswers, option];
        return { ...prev, [questionId]: newAnswers };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const answeredQuestions = Object.keys(responses).filter(
      (key) => responses[key] && responses[key].length > 0
    );

    if (answeredQuestions.length < surveyQuestions.length) {
      setError('กรุณาตอบคำถามให้ครบทุกข้อ');
      return;
    }

    setIsLoading(true);
    try {
      const finalUserData = {
        ...personalData,
        ...responses,
      };
      await supabase.registerUser(finalUserData);
      navigate('/login', { state: { registrationSuccess: true } });
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white p-4">
      <div className="w-full max-w-sm">
        <img src="http://in2it-service.com/DNA/dna-logo.png" alt="Logo" className="h-20 w-auto mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">อีกนิดเดียว!</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6 max-h-[60vh] overflow-y-auto pr-2 pb-4 hide-scrollbar">
          {surveyQuestions.map(q => (
            <div key={q.id}>
              <label className="font-semibold text-gray-700">{q.text}</label>
              {q.subtext && <p className="text-sm text-gray-500 mb-3">{q.subtext}</p>}
              <div className="space-y-3">
                {q.options.map(option => (
                  <label key={option} className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                    <input
                      type="checkbox"
                      checked={responses[q.id]?.includes(option) || false}
                      onChange={() => handleResponseChange(q.id, option)}
                      className="h-5 w-5 text-primary rounded border-gray-300 focus:ring-primary flex-shrink-0"
                    />
                    <span className="ml-3 text-base text-gray-700">{option}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </form>

        <div className="mt-6 space-y-3">
          {error && <p className="text-red-500 text-base text-center">{error}</p>}
          
          <button type="submit" onClick={handleSubmit} disabled={isLoading} className="w-full bg-primary text-white font-bold py-3 px-4 rounded-lg hover:opacity-90 disabled:opacity-50 transition duration-300">
            {isLoading ? <div className="w-6 h-6 border-2 border-t-2 border-white border-t-transparent rounded-full animate-spin mx-auto"></div> : 'เสร็จสิ้น'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PostRegisterSurveyPage;