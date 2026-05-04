import React, { useState } from 'react';
import { Ingredient, FeedType } from '../types';
import { Bot, RefreshCcw, Trash2, Plus, Sparkles } from 'lucide-react';
import { generateIngredientProfile } from '../services/aiService';

interface IngredientsTableProps {
  ingredients: Ingredient[];
  onChange: (ingredients: Ingredient[]) => void;
  onAdd: (ing: Ingredient) => void;
  onDelete: (id: string) => void;
  onUpdateAI: () => void;
  isUpdatingPrice: boolean;
}

export function IngredientsTable({ ingredients, onChange, onAdd, onDelete, onUpdateAI, isUpdatingPrice }: IngredientsTableProps) {
  const [newIng, setNewIng] = useState<Partial<Ingredient>>({
    name: '', type: 'concentrate', price: 0, me: 0, cp: 0, dm: 0, ndf: 0
  });
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [autoFillNote, setAutoFillNote] = useState<string | null>(null);

  const handleChange = (id: string, field: keyof Ingredient, value: any) => {
    const updated = ingredients.map(ing => 
      ing.id === id ? { ...ing, [field]: value } : ing
    );
    onChange(updated);
  };

  const toggleActive = (id: string) => {
    const updated = ingredients.map(ing => 
      ing.id === id ? { ...ing, isActive: !ing.isActive } : ing
    );
    onChange(updated);
  };

  const handleAddNew = () => {
    if (!newIng.name) return;
    onAdd({
      ...(newIng as Ingredient),
      id: Date.now().toString(),
      isActive: true,
    });
    setNewIng({ name: '', type: 'concentrate', price: 0, me: 0, cp: 0, dm: 0, ndf: 0 });
    setAutoFillNote(null);
  };

  const handleNewChange = (field: keyof Ingredient, value: any) => {
    setNewIng(prev => ({ ...prev, [field]: value }));
  };

  const handleAutoFill = async () => {
    if (!newIng.name) return;
    setIsAutoFilling(true);
    setAutoFillNote(null);
    try {
      const profile = await generateIngredientProfile(newIng.name);
      
      setNewIng({
        name: profile.name || newIng.name,
        type: profile.ndf_percent > 20 ? 'roughage' : 'concentrate', // simple heuristic if ai doesnt explicitly provide type
        cp: profile.cp_percent || 0,
        me: profile.me_mcal_per_kg || 0,
        dm: profile.dry_matter_percent || 0,
        ndf: profile.ndf_percent || 0,
        price: profile.price_local_currency_per_kg || 0,
      });

      let confText = profile.confidence_score >= 90 ? 'موثوق' 
                   : profile.confidence_score >= 70 ? 'تقدير إقليمي جيد' 
                   : 'تقدير تقريبي';

      setAutoFillNote(`مستشار التغذية (${confText}): ${profile.notes}`);
    } catch (error: any) {
      alert(error.message || 'فشل الجلب');
    } finally {
      setIsAutoFilling(false);
    }
  };

  return (
    <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-[20px] p-5 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] flex flex-col overflow-hidden">
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-base font-semibold m-0 text-white">المكونات المتاحة وأسعار السوق</h2>
        <button 
          onClick={onUpdateAI}
          disabled={isUpdatingPrice}
          className="flex items-center gap-2 bg-white/5 border border-white/20 text-white px-3 py-1.5 rounded-lg text-xs cursor-pointer hover:bg-white/10 transition disabled:opacity-50"
        >
          {isUpdatingPrice ? <RefreshCcw className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
          تحديث الأسعار بالذكاء الاصطناعي
        </button>
      </div>

      <div className="overflow-x-auto pb-2">
        <table className="w-full border-collapse mt-2 text-sm">
          <thead>
            <tr>
              <th className="p-2 text-center text-[#88a088] text-xs font-semibold border-b border-white/10 w-12">متوفر</th>
              <th className="p-2 text-right text-[#88a088] text-xs font-semibold border-b border-white/10 w-48">المكون</th>
              <th className="p-2 text-right text-[#88a088] text-xs font-semibold border-b border-white/10 w-28 hidden md:table-cell">النوع</th>
              <th className="p-2 text-right text-[#88a088] text-xs font-semibold border-b border-white/10 w-24">السعر (ج.م)</th>
              <th className="p-2 text-center text-[#88a088] text-xs font-semibold border-b border-white/10 w-16">الطاقة (ME)</th>
              <th className="p-2 text-center text-[#88a088] text-xs font-semibold border-b border-white/10 w-16">بروتين (CP)</th>
              <th className="p-2 text-center text-[#88a088] text-xs font-semibold border-b border-white/10 w-16">صلابة (DM)</th>
              <th className="p-2 text-center text-[#88a088] text-xs font-semibold border-b border-white/10 w-16">ألياف (NDF)</th>
              <th className="p-2 text-center text-[#88a088] text-xs font-semibold border-b border-white/10 w-12">حذف</th>
            </tr>
          </thead>
          <tbody className="text-[13px] text-white">
            {ingredients.map(ing => (
               <tr key={ing.id} className={ing.isActive ? 'border-b border-white/5 hover:bg-white/5' : 'border-b border-white/5 opacity-50'}>
               <td className="p-2 text-center">
                 <input 
                   type="checkbox" 
                   checked={ing.isActive}
                   onChange={() => toggleActive(ing.id)}
                   className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                 />
               </td>
               <td className="p-2">
                 <input 
                    type="text"
                    value={ing.name}
                    onChange={(e) => handleChange(ing.id, 'name', e.target.value)}
                    disabled={!ing.isActive}
                    className="w-full bg-black/30 border border-transparent hover:border-white/20 rounded-md p-1.5 text-white outline-none focus:border-emerald-500 disabled:bg-transparent"
                  />
               </td>
               <td className="p-2 hidden md:table-cell text-[#a0c0a0]">
                 <select 
                    value={ing.type}
                    onChange={(e) => handleChange(ing.id, 'type', e.target.value)}
                    disabled={!ing.isActive}
                    className="w-full bg-transparent border border-transparent hover:border-white/20 rounded-md p-1.5 text-[#a0c0a0] outline-none focus:border-emerald-500 disabled:opacity-75"
                 >
                    <option className="text-black" value="concentrate">مركز</option>
                    <option className="text-black" value="roughage">مالئة</option>
                 </select>
               </td>
               <td className="p-2">
                 <input 
                   type="number"
                   value={ing.price}
                   onChange={(e) => handleChange(ing.id, 'price', parseFloat(e.target.value) || 0)}
                   disabled={!ing.isActive}
                   className="w-full bg-black/30 border border-white/20 rounded-md p-1.5 text-white outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-transparent"
                 />
               </td>
               <td className="p-2">
                 <input 
                   type="number"
                   value={ing.me}
                   onChange={(e) => handleChange(ing.id, 'me', parseFloat(e.target.value) || 0)}
                   disabled={!ing.isActive}
                   className="w-full bg-black/30 border border-white/20 rounded-md p-1.5 text-center text-white outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-transparent"
                 />
               </td>
               <td className="p-2">
                 <input 
                   type="number"
                   value={ing.cp}
                   onChange={(e) => handleChange(ing.id, 'cp', parseFloat(e.target.value) || 0)}
                   disabled={!ing.isActive}
                   className="w-full bg-black/30 border border-white/20 rounded-md p-1.5 text-center text-white outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-transparent"
                 />
               </td>
               <td className="p-2">
                 <input 
                   type="number"
                   value={ing.dm}
                   onChange={(e) => handleChange(ing.id, 'dm', parseFloat(e.target.value) || 0)}
                   disabled={!ing.isActive}
                   className="w-full bg-black/30 border border-white/20 rounded-md p-1.5 text-center text-white outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-transparent"
                 />
               </td>
               <td className="p-2">
                 <input 
                   type="number"
                   value={ing.ndf || 0}
                   onChange={(e) => handleChange(ing.id, 'ndf', parseFloat(e.target.value) || 0)}
                   disabled={!ing.isActive}
                   className="w-full bg-black/30 border border-white/20 rounded-md p-1.5 text-center text-emerald-100 outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-transparent"
                 />
               </td>
               <td className="p-2 text-center">
                 <button onClick={() => onDelete(ing.id)} className="text-red-400 hover:text-red-300 p-1 rounded-md hover:bg-white/10 transition">
                   <Trash2 className="w-4 h-4 mx-auto" />
                 </button>
               </td>
             </tr>
            ))}
            
            {/* Add New Row */}
            <tr className="border-t-2 border-emerald-500/30 bg-emerald-900/10">
              <td className="p-2 text-center text-emerald-400 opacity-60"><Plus className="w-4 h-4 mx-auto" /></td>
              <td className="p-2 relative">
                <div className="flex items-center gap-1">
                  <input 
                    type="text" 
                    placeholder="اسم المكون..." 
                    value={newIng.name} 
                    onChange={(e) => handleNewChange('name', e.target.value)} 
                    className="w-full bg-black/30 border border-emerald-500/30 rounded-md p-1.5 text-white outline-none focus:ring-2 focus:ring-emerald-500 placeholder-white/30" 
                  />
                  <button 
                    onClick={handleAutoFill} 
                    disabled={!newIng.name || isAutoFilling}
                    title="تحليل بالذكاء الاصطناعي (يملأ كل القيم تلقائياً)"
                    className="bg-blue-600/20 text-blue-400 hover:bg-blue-600/40 p-1.5 rounded-md transition disabled:opacity-50 shrink-0"
                  >
                    {isAutoFilling ? <RefreshCcw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  </button>
                </div>
              </td>
              <td className="p-2 hidden md:table-cell">
                <select 
                  value={newIng.type} 
                  onChange={(e) => handleNewChange('type', e.target.value)} 
                  className="w-full bg-black/30 border border-emerald-500/30 rounded-md p-1.5 text-[#a0c0a0] outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option className="text-black" value="concentrate">مركز</option>
                  <option className="text-black" value="roughage">مالئة</option>
                </select>
              </td>
              <td className="p-2">
                <input type="number" placeholder="0" value={newIng.price || ''} onChange={(e) => handleNewChange('price', parseFloat(e.target.value) || 0)} className="w-full bg-black/30 border border-emerald-500/30 rounded-md p-1.5 text-white outline-none focus:ring-2 focus:ring-emerald-500" />
              </td>
              <td className="p-2">
                <input type="number" placeholder="0" value={newIng.me || ''} onChange={(e) => handleNewChange('me', parseFloat(e.target.value) || 0)} className="w-full bg-black/30 border border-emerald-500/30 rounded-md p-1.5 text-center text-white outline-none focus:ring-2 focus:ring-emerald-500" />
              </td>
              <td className="p-2">
                <input type="number" placeholder="0" value={newIng.cp || ''} onChange={(e) => handleNewChange('cp', parseFloat(e.target.value) || 0)} className="w-full bg-black/30 border border-emerald-500/30 rounded-md p-1.5 text-center text-white outline-none focus:ring-2 focus:ring-emerald-500" />
              </td>
              <td className="p-2">
                <input type="number" placeholder="0" value={newIng.dm || ''} onChange={(e) => handleNewChange('dm', parseFloat(e.target.value) || 0)} className="w-full bg-black/30 border border-emerald-500/30 rounded-md p-1.5 text-center text-white outline-none focus:ring-2 focus:ring-emerald-500" />
              </td>
              <td className="p-2">
                <input type="number" placeholder="0" value={newIng.ndf || ''} onChange={(e) => handleNewChange('ndf', parseFloat(e.target.value) || 0)} className="w-full bg-black/30 border border-emerald-500/30 rounded-md p-1.5 text-center text-emerald-100 outline-none focus:ring-2 focus:ring-emerald-500" />
              </td>
              <td className="p-2 text-center">
                <button onClick={handleAddNew} disabled={!newIng.name} className="text-emerald-400 hover:text-emerald-300 p-1.5 rounded-md hover:bg-emerald-400/20 transition disabled:opacity-50 disabled:hover:bg-transparent">
                  إضافة
                </button>
              </td>
            </tr>

            {autoFillNote && (
              <tr className="bg-blue-900/10">
                <td colSpan={9} className="p-2 text-xs text-blue-300 italic border-b border-emerald-500/30 pb-3">
                  <Sparkles className="w-3 h-3 inline-block mr-1 ml-1" />
                  {autoFillNote}
                </td>
              </tr>
            )}

          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-[#88a088] mt-3">
        * يتم حساب ME و CP على أساس المادة الجافة (DM Basis). السعر للوزن الطبيعي (As-Fed).
        لكل مكون، يمكنك تعديل القيم، وتحديد ما إذا كان سيستخدم (علامة الصح). 
      </p>
    </div>
  );
}
