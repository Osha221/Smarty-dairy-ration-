import React, { useState } from 'react';
import { FormulationReport, CalibrationFactors } from '../types';
import { CheckCircle2, Factory, Cpu, Info } from 'lucide-react';

interface ResultsReportProps {
  report: FormulationReport | null;
  onCalibrate?: (actualMilk: number) => void;
  calibrationFactors?: CalibrationFactors;
}

export function ResultsReport({ report, onCalibrate, calibrationFactors }: ResultsReportProps) {
  const [actualMilk, setActualMilk] = useState<string>('');
  
  if (!report) return null;

  return (
    <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-[20px] p-5 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] flex flex-col gap-5 printable">
      
      <div className="flex items-center gap-3">
        <div className="bg-emerald-400/20 text-emerald-400 p-2 rounded-xl">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-base font-semibold m-0 text-white">النتيجة النهائية لمعطيات المزرعة (الرأس الواحدة)</h2>
          <p className="text-[12px] m-0 text-[#88a088]">حساب الدورة الموحدة للبيانات المتاحة.</p>
        </div>
      </div>

      {report.results.length > 0 ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            
            <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 flex flex-col">
              <span className="text-[11px] text-[#a0c0a0] opacity-80 mb-1">البروتين المحقق (CP)</span>
              <span className="text-xl font-bold text-white mb-0.5">
                {report.suppliedCP.toFixed(2)}٪
              </span>
              <span className="text-[10px] text-[#88a088]">الهدف: {report.targetCP}٪</span>
            </div>
            
            <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 flex flex-col">
              <span className="text-[11px] text-[#a0c0a0] opacity-80 mb-1">الطاقة المحققة (ME)</span>
              <span className="text-xl font-bold text-white mb-0.5">
                {report.suppliedME.toFixed(2)} Mcal
              </span>
              <span className="text-[10px] text-[#88a088]">الهدف: {report.targetME}</span>
            </div>
            
            <div className="bg-black/20 p-3.5 rounded-xl border border-white/5 flex flex-col">
              <span className="text-[11px] text-[#a0c0a0] opacity-80 mb-1">نسبة الألياف (NDF)</span>
              <span className="text-xl font-bold text-white">
                {report.suppliedNDF.toFixed(1)}٪
              </span>
              <span className="text-[10px] text-[#88a088]">الأمثل: 30-35%</span>
            </div>
            
            <div className="bg-emerald-400/10 p-3.5 rounded-xl border border-emerald-400/20 flex flex-col justify-between">
              <div>
                <span className="text-[11px] text-emerald-400 mb-1 inline-block">التكلفة اليومية للرأس</span>
                <span className="text-xl font-bold text-white block">
                  {report.costPerHead.toFixed(2)} ج.م
                </span>
              </div>
            </div>

          </div>

          {/* Unified Decision Engine Panel */}
          <div className="bg-gradient-to-l from-emerald-900/40 to-[#0d1b11] border border-emerald-500/20 rounded-2xl p-5 shadow-lg mt-2">
            <h3 className="text-emerald-400 font-bold mb-4 flex items-center gap-2 border-b border-emerald-500/20 pb-3">
              <span className="bg-emerald-500/20 p-1.5 rounded-lg"><Factory className="w-5 h-5 text-emerald-400" /></span>
              مستشار التغذية الذكي (قرار موحد)
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Intelligent Milk Prediction */}
              <div>
                <div className="text-[12px] text-[#a0c0a0] mb-1">الإنتاج المتوقع:</div>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-4xl font-black text-white">{report.milkPrediction.adjustedLiters.toFixed(1)}</span>
                  <span className="text-sm text-[#88a088]">لتر / يوم</span>
                </div>
                
                <div className="bg-black/20 p-3 rounded-xl space-y-2">
                  <div className="flex justify-between items-center text-[12px]">
                    <span className="text-[#88a088]">العامل المُحجّم (Limiting Factor):</span>
                    <span className="font-bold text-white">{report.decisionSummary.limitingFactor}</span>
                  </div>
                  <div className="flex justify-between items-center text-[12px] border-t border-white/5 pt-2">
                    <span className="text-[#88a088]">حالة الأداء:</span>
                    <span className="font-bold text-white">{report.decisionSummary.performanceStatus}</span>
                  </div>
                </div>
              </div>

              {/* Recommendation */}
              <div className="flex flex-col justify-center">
                <div className="bg-emerald-800/20 border border-emerald-500/30 rounded-xl p-4 flex gap-3 h-full items-start">
                   <Info className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
                   <div>
                     <div className="text-emerald-400 text-sm font-bold mb-1">خطة العمل والتوصية النهائية:</div>
                     <p className="text-[13px] leading-relaxed text-emerald-100/90 m-0">
                       {report.decisionSummary.recommendation}
                     </p>
                   </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2">
            <h3 className="text-sm font-semibold text-[#a0c0a0] mb-3 flex items-center gap-2">
              <Factory className="w-4 h-4" /> 
              وصفة الخلط
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right border-collapse">
                <thead>
                  <tr>
                    <th className="p-2 text-[#88a088] text-xs font-semibold border-b border-white/10">المكون العلفي</th>
                    <th className="p-2 text-center text-[#88a088] text-xs font-semibold border-b border-white/10 w-24">النسبة</th>
                    <th className="p-2 text-center text-[#88a088] text-xs font-semibold border-b border-white/10 w-24">الكمية (كجم)</th>
                    <th className="p-2 text-center text-[#88a088] text-xs font-semibold border-b border-white/10 w-24">الكمية (جرام)</th>
                    <th className="p-2 text-center text-[#88a088] text-xs font-semibold border-b border-white/10 w-28">التكلفة (ج.م)</th>
                  </tr>
                </thead>
                <tbody className="text-[13px] text-white">
                  {report.results.map((r, i) => (
                    <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                      <td className="p-3">{r.name}</td>
                      <td className="p-3 text-center">{r.percentageAsFed.toFixed(2)}٪</td>
                      <td className="p-3 text-center">{r.amountAsFedKg.toFixed(2)}</td>
                      <td className="p-3 text-center font-mono opacity-80">{r.amountAsFedGrams.toLocaleString(undefined, { maximumFractionDigits: 0 })} g</td>
                      <td className="p-3 text-center">{r.costEGPPerHead.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 pt-4 border-t border-white/20 flex flex-col sm:flex-row justify-between items-center gap-4">
              <div>
                <span className="text-sm opacity-60 text-white">إجمالي تكلفة القطيع ({report.results.length > 0 ? (report.totalHerdCost / report.costPerHead).toFixed(0) : '?'} رأس):</span>
                <span className="text-lg font-bold text-emerald-400 mr-2">
                  {report.totalHerdCost.toLocaleString(undefined, { maximumFractionDigits: 0 })} ج.م / يوم
                </span>
              </div>
              <button onClick={() => window.print()} className="bg-white text-[#0d1b11] px-5 py-2 rounded-lg font-semibold text-[13px] hover:bg-gray-200 transition cursor-pointer">
                تصدير التقرير
              </button>
            </div>
            
            {/* Calibration & Farm Memory Feedback Loop */}
            {onCalibrate && calibrationFactors && (
              <div className="mt-8 bg-blue-900/10 border border-blue-500/20 rounded-xl p-5 printable:hidden">
                 <h3 className="text-sm font-semibold text-blue-300 mb-2 flex items-center gap-2 border-b border-blue-500/20 pb-2">
                   <Cpu className="w-5 h-5" />
                   معايرة النظام الذكي وتخزين ذاكرة المزرعة
                 </h3>
                 <p className="text-[12px] text-blue-200/80 mb-4">
                   هل تختلف كمية اللبن الفعلية المنتجة في المزرعة عن توقعات النظام ({report.milkPrediction.adjustedLiters.toFixed(1)} لتر)؟ 
                   أدخل الكمية الفعلية ليقوم النظام بظبط الثوابت المرجعية وتخزين هذه الدورة في ذاكرة المزرعة لتحسين دقة الإنتاج في المرات القادمة.
                 </p>
                 <div className="flex flex-col sm:flex-row gap-3 items-center">
                    <input 
                      type="number" 
                      placeholder="متوسط الإنتاج الفعلي للرأس (لتر)"
                      className="bg-black/30 border border-blue-500/30 text-white p-2.5 rounded-lg text-sm w-full sm:w-64 focus:outline-none focus:border-blue-400"
                      value={actualMilk}
                      onChange={(e) => setActualMilk(e.target.value)}
                    />
                    <button 
                      onClick={() => {
                        const val = parseFloat(actualMilk);
                        if (!isNaN(val) && val > 0) {
                           onCalibrate(val);
                           setActualMilk('');
                        }
                      }}
                      className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition w-full sm:w-auto"
                    >
                      تحديث وحفظ في ذاكرة المزرعة
                    </button>
                 </div>
              </div>
            )}
            
          </div>
        </>
      ) : (
        <div className="text-center py-6 text-[#a0c0a0] opacity-80 text-sm">
          {report.decisionSummary.recommendation}
        </div>
      )}
    </div>
  );
}
