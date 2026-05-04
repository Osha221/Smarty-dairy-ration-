import React, { useState, useEffect } from 'react';
import { Milk, Calculator, Database } from 'lucide-react';
import { AnimalProfile, Ingredient, FormulationReport, CalibrationFactors } from './types';
import { AnimalForm } from './components/AnimalForm';
import { IngredientsTable } from './components/IngredientsTable';
import { ResultsReport } from './components/ResultsReport';
import { calculateRation, calibrateSystem } from './lib/rationEngine';
import { updatePricesWithAI } from './services/aiService';
import { db } from './lib/db';
import { useLiveQuery } from 'dexie-react-hooks';

const defaultIngredients: Ingredient[] = [
  { id: '1', name: 'ذرة صفراء (Yellow Corn)', type: 'concentrate', price: 14, me: 3.1, cp: 8.5, dm: 88, ndf: 9, isActive: true },
  { id: '2', name: 'كسب فول صويا (Soybean Meal 44%)', type: 'concentrate', price: 28, me: 2.9, cp: 44, dm: 89, ndf: 15, isActive: true },
  { id: '3', name: 'ردة قمح (Wheat Bran)', type: 'concentrate', price: 11, me: 2.5, cp: 15, dm: 89, ndf: 42, isActive: true },
  { id: '4', name: 'دريس برسيم (Alfalfa Hay)', type: 'roughage', price: 8, me: 2.0, cp: 16, dm: 85, ndf: 45, isActive: true },
  { id: '5', name: 'سيلاج ذرة (Corn Silage)', type: 'roughage', price: 3, me: 2.2, cp: 8, dm: 30, ndf: 45, isActive: true },
  { id: '6', name: 'قش أرز (Rice Straw)', type: 'roughage', price: 1.5, me: 1.5, cp: 4, dm: 90, ndf: 75, isActive: true }
];

export default function App() {
  const FARM_ID = 'default_farm';

  const [profile, setProfile] = useState<AnimalProfile>({
    type: 'cow',
    weight: 500,
    ageValue: 3,
    ageUnit: 'years',
    goal: 'milk',
    count: 50
  });

  const [ingredients, setIngredients] = useState<Ingredient[]>(defaultIngredients);
  const [report, setReport] = useState<FormulationReport | null>(null);
  const [isUpdatingPrice, setIsUpdatingPrice] = useState(false);
  const [calibrationParams, setCalibrationParams] = useState<CalibrationFactors>({
    energyEfficiency: 0.85,
    proteinEfficiency: 0.65,
    rumenSensitivity: 1.0
  });

  // Load from Dexie on mount
  useEffect(() => {
    db.settings.get(FARM_ID).then(settings => {
      if (settings) {
        setCalibrationParams(settings.factors);
      }
    });
  }, []);

  const savedRecordsCount = useLiveQuery(() => db.records.count()) || 0;

  const handleCalculate = () => {
    const res = calculateRation(profile, ingredients, calibrationParams);
    setReport(res);
  };

  const handleCalibrate = async (actualMilk: number) => {
    if (!report) return;
    const newFactors = calibrateSystem(actualMilk, report, calibrationParams);
    setCalibrationParams(newFactors);
    // Save new factors to Memory
    await db.settings.put({ farmId: FARM_ID, factors: newFactors });
    
    // Save execution run to historical records
    await db.records.add({
      farmId: FARM_ID,
      date: new Date().toISOString(),
      animalType: profile.type,
      count: profile.count,
      actualMilk,
      predictedMilk: report.milkPrediction.adjustedLiters,
      dmi: report.totalDMI,
      cp: report.suppliedCP,
      me: report.suppliedME,
      ndf: report.suppliedNDF,
      costPerDay: report.costPerHead
    });

    // Auto-recalculate with new factors
    const res = calculateRation(profile, ingredients, newFactors);
    setReport(res);
    alert('تم تحليل معطيات مزرعتك، وتحديث كفاءة الهضم وحفظها في ذاكرة المزرعة بنجاح.');
  };

  const handleAddIngredient = (newIng: Ingredient) => {
    setIngredients([...ingredients, newIng]);
  };

  const handleDeleteIngredient = (id: string) => {
    setIngredients(ingredients.filter(ing => ing.id !== id));
  };

  const handleUpdatePrices = async () => {
    setIsUpdatingPrice(true);
    try {
      const updated = await updatePricesWithAI(ingredients);
      setIngredients(updated);
      alert('تم تحديث الأسعار بنجاح عبر الذكاء الاصطناعي.');
    } catch (err: any) {
      alert(err.message || 'فشل التحديث.');
    } finally {
      setIsUpdatingPrice(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#0d1b11] text-[#f0f7f0] font-sans selection:bg-emerald-500/30 bg-[radial-gradient(circle_at_10%_20%,rgba(45,90,45,0.3)_0%,transparent_50%),radial-gradient(circle_at_90%_80%,rgba(20,60,120,0.2)_0%,transparent_50%)]">
      
      {/* Header */}
      <header className="px-6 py-5 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-2 border-b border-white/5 pb-6">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-400 w-10 h-10 rounded-xl flex items-center justify-center text-[#0d1b11]">
             <Milk className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl m-0 tracking-wide font-black text-[#f0f7f0]">
              Smart Dairy Ration <span className="font-light opacity-70 text-lg">| الحلاب المتكامل</span>
            </h1>
          </div>
        </div>
        
        <div className="flex items-center gap-2 bg-blue-900/30 border border-blue-500/30 px-4 py-2 rounded-xl text-blue-200 text-sm font-semibold">
          <Database className="w-5 h-5 text-blue-400" />
          <span className="hidden sm:inline">ذاكرة المزرعة: </span>
          <span className="font-mono text-emerald-400">{savedRecordsCount}</span> دورات مسجلة
        </div>
      </header>

      {/* Main Layout */}
      <div className="max-w-7xl mx-auto px-4 pb-8 grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start">
        
        <aside className="flex flex-col gap-4">
          <AnimalForm profile={profile} onChange={setProfile} />
          
          <div className="pt-1">
            <button 
              onClick={handleCalculate}
              className="w-full flex justify-center items-center gap-2 bg-gradient-to-br from-emerald-400 to-emerald-600 text-white font-bold py-3 px-4 rounded-xl shadow-[0_4px_15px_rgba(5,150,105,0.3)] hover:scale-[1.02] transition-transform"
            >
              <Calculator className="w-5 h-5" />
              حساب التركيبة المثالية
            </button>
          </div>
        </aside>

        <main className="flex flex-col gap-6">
          <IngredientsTable 
            ingredients={ingredients} 
            onChange={setIngredients}
            onAdd={handleAddIngredient}
            onDelete={handleDeleteIngredient}
            onUpdateAI={handleUpdatePrices}
            isUpdatingPrice={isUpdatingPrice}
          />

          {report && (
            <ResultsReport 
              report={report} 
              onCalibrate={handleCalibrate} 
              calibrationFactors={calibrationParams} 
            />
          )}
        </main>

      </div>

    </div>
  );
}
