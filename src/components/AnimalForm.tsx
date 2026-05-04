import React from 'react';
import { AnimalProfile, AnimalType, ProductionGoal } from '../types';

interface AnimalFormProps {
  profile: AnimalProfile;
  onChange: (profile: AnimalProfile) => void;
}

export function AnimalForm({ profile, onChange }: AnimalFormProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    let parsedValue: string | number = value;
    if (type === 'number') {
      parsedValue = value ? parseFloat(value) : 0;
    }
    onChange({ ...profile, [name]: parsedValue });
  };

  return (
    <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-[20px] p-5 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] flex flex-col gap-4">
      <h2 className="text-base font-semibold text-emerald-400 m-0">بيانات القطيع</h2>
      <div className="flex flex-col gap-4 pt-1">
        
        <div className="flex flex-col gap-1.5">
          <label className="block text-[13px] font-semibold text-[#a0c0a0] mb-0.5">نوع الحيوان</label>
          <select 
            name="type" 
            value={profile.type} 
            onChange={handleChange}
            className="w-full bg-black/30 border border-white/20 rounded-lg p-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option className="text-black" value="cow">أبقار (Cow)</option>
            <option className="text-black" value="buffalo">جاموس (Buffalo)</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="block text-[13px] font-semibold text-[#a0c0a0] mb-0.5">الوزن (كجم)</label>
            <input 
              type="number" 
              name="weight" 
              value={profile.weight || ''} 
              onChange={handleChange}
              className="w-full bg-black/30 border border-white/20 rounded-lg p-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="500"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="block text-[13px] font-semibold text-[#a0c0a0] mb-0.5">العمر</label>
            <div className="flex gap-2">
              <input 
                type="number" 
                name="ageValue" 
                value={profile.ageValue || ''} 
                onChange={handleChange}
                className="w-1/2 bg-black/30 border border-white/20 rounded-lg p-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="3"
              />
              <select 
                name="ageUnit" 
                value={profile.ageUnit} 
                onChange={handleChange}
                className="w-1/2 bg-black/30 border border-white/20 rounded-lg p-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option className="text-black" value="days">يوم</option>
                <option className="text-black" value="weeks">أسبوع</option>
                <option className="text-black" value="months">شهر</option>
                <option className="text-black" value="years">سنة</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="block text-[13px] font-semibold text-[#a0c0a0] mb-0.5">الهدف الإنتاجي</label>
          <select 
            name="goal" 
            value={profile.goal} 
            onChange={handleChange}
            className="w-full bg-black/30 border border-white/20 rounded-lg p-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option className="text-black" value="milk">إنتاج حليب (Milk)</option>
            <option className="text-black" value="growth">تسمين / نمو (Growth)</option>
            <option className="text-black" value="pregnancy">حمل (Pregnancy)</option>
            <option className="text-black" value="maintenance">صيانة دورية (Maintenance)</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="block text-[13px] font-semibold text-[#a0c0a0] mb-0.5">عدد الرؤوس بالقطيع</label>
          <input 
            type="number" 
            name="count" 
            value={profile.count || ''} 
            onChange={handleChange}
            className="w-full bg-black/30 border border-white/20 rounded-lg p-2.5 text-white text-sm outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="100"
          />
        </div>

      </div>
    </div>
  );
}
