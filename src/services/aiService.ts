import { GoogleGenAI } from '@google/genai';
import { Ingredient } from '../types';
import { FEED_DATABASE } from '../lib/feedDatabase';
import { estimateFeed } from '../lib/feedEstimator';

export interface AIFeedProfile {
  name: string;
  cp_percent: number;
  me_mcal_per_kg: number;
  ndf_percent: number;
  dry_matter_percent: number;
  price_local_currency_per_kg: number;
  confidence_score: number;
  notes: string;
}

export async function generateIngredientProfile(ingredientName: string): Promise<AIFeedProfile> {
  const normalizedInput = ingredientName.toLowerCase().trim();

  // Basic alias matching for standard Egyptian inputs
  const aliases: Record<string, string> = {
    'ذرة': 'corn',
    'ذره': 'corn',
    'ذرة صفراء': 'corn',
    'corn': 'corn',
    'صويا': 'soybean meal',
    'كسب صويا': 'soybean meal',
    'صويا 44': 'soybean meal',
    'soybean meal': 'soybean meal',
    'برسيم': 'berseem',
    'دريس برسيم': 'berseem',
    'دريس': 'berseem',
    'berseem clover': 'berseem',
    'berseem': 'berseem',
    'قش': 'rice straw',
    'تبن أرز': 'rice straw',
    'قش ارز': 'rice straw',
    'قش أرز': 'rice straw',
    'rice straw': 'rice straw',
    'ردة': 'wheat_bran',
    'رده': 'wheat_bran',
    'نخالة': 'wheat_bran',
    'نخاله': 'wheat_bran',
    'ردة قمح': 'wheat_bran',
    'wheat bran': 'wheat_bran'
  };

  const dbKey = aliases[normalizedInput] || normalizedInput;
  const localFeed = FEED_DATABASE[dbKey];

  // Fast-path 1: Offline Standard DB Resolution
  if (localFeed) {
     return {
       name: `${localFeed.name} (قواعد بيانات موثوقة)`,
       cp_percent: localFeed.cp,
       me_mcal_per_kg: localFeed.me,
       ndf_percent: localFeed.ndf,
       dry_matter_percent: localFeed.dm,
       price_local_currency_per_kg: localFeed.price,
       confidence_score: 100,
       notes: 'تم جلب هذا المكون ومواصفاته الكاملة من قاعدة البيانات المحلية الموثوقة فوراً بدون انتظار.'
     };
  }

  // AI Pipeline
  const apiKey = process.env.GEMINI_API_KEY;
  
  // Fast-path 2: Offline Heuristic Estimator (if no API Key exists)
  if (!apiKey) {
    console.warn('No API key found. Using heuristic feed estimator.');
    const estimation = estimateFeed(ingredientName);
    return {
       name: `${estimation.name} (تقدير أولي)`,
       cp_percent: estimation.cp,
       me_mcal_per_kg: estimation.me,
       ndf_percent: estimation.ndf,
       dry_matter_percent: estimation.dm,
       price_local_currency_per_kg: estimation.price,
       confidence_score: estimation.confidence,
       notes: `طاقة (${estimation.me_range}), بروتين (${estimation.cp_range}%): ${estimation.basis}`
    };
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `You are a senior animal nutrition data scientist and agricultural AI systems engineer working on the Smart Dairy Ration system in Egypt.
When the user provides the name of a feed ingredient you must automatically generate a full nutrient profile and economic estimate.

Input Ingredient: "${ingredientName}"

Logic Rules:
1. If ingredient is known standard feed -> Use standard NRC/INRA values.
2. If region-specific (Egyptian feeds like berseem, corn silage, etc) -> Use realistic Egyptian agricultural values.
3. If unknown/ambiguous -> Estimate based on closest feed category.
4. Price Model: Estimate price based on local Egyptian market averages in EGP (low for roughage, medium for grains, high for protein).
5. Confidence Score (0-100): 90+ for standard, 70-89 for regional variation, 40-69 for estimated similar, <40 for weak estimation.
6. NEVER ask for values, NEVER return empty fields, NEVER fail. Always return the best practical estimation.

Return ONLY a JSON object exactly matching this structure (no markdown tags, no markdown code blocks, strict JSON format only):
{
  "name": "${ingredientName} (English Translation)",
  "cp_percent": 0,
  "me_mcal_per_kg": 0,
  "ndf_percent": 0,
  "dry_matter_percent": 0,
  "price_local_currency_per_kg": 0,
  "confidence_score": 0,
  "notes": "Short explanation in Arabic"
}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    if (response.text) {
        return JSON.parse(response.text) as AIFeedProfile;
    } else {
        throw new Error('No text returned from AI.');
    }
  } catch (error) {
    console.error("AI Auto-Fill Error:", error);
    // Fallback in case AI times out, returns malformed JSON, or fails
    const estimation = estimateFeed(ingredientName);
    return {
       name: `${estimation.name} (Heuristic Fallback)`,
       cp_percent: estimation.cp,
       me_mcal_per_kg: estimation.me,
       ndf_percent: estimation.ndf,
       dry_matter_percent: estimation.dm,
       price_local_currency_per_kg: estimation.price,
       confidence_score: estimation.confidence,
       notes: `طاقة (${estimation.me_range}), بروتين (${estimation.cp_range}%): ${estimation.basis}`
    };
  }
}

export interface AIOptimizedRation {
  ration: { name: string; percentage: number }[];
  nutrients: { cp: number; me: number; ndf: number };
  milk: { expected: number; adjusted: number };
  rumen_score: number;
  limiting_factor: string;
  cost_per_day: number;
  farm_learning: { energy_efficiency: number; protein_efficiency: number };
  recommendation: string;
  explanation: string;
}

export async function optimizeRationWithAI(
  profile: any,
  ingredients: Ingredient[],
  farmMemory?: any
): Promise<AIOptimizedRation> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('لم يتم العثور على مفتاح API (GEMINI_API_KEY)');
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `🧠 PROMPT — SMART RATION OPTIMIZER + FARM LEARNING SYSTEM

You are a senior dairy nutrition AI engineer building an advanced system for:
Smart Dairy Ration

CORE MISSION: Design an intelligent system that:
1. Automatically optimizes dairy ration formulation
2. Learns from real farm performance over time
3. Improves prediction accuracy using feedback loops
4. Adjusts nutrient efficiency based on real milk yield

INPUT DATA:
A) Ingredients List:
${ingredients.map(i => `- ${i.name} (Type: ${i.type}): CP ${i.cp}%, ME ${i.me} Mcal/kg, NDF ${i.ndf}%, DM ${i.dm}%, Price ${i.price} EGP/kg`).join('\n')}

B) Animal Profile:
- Species: ${profile.type}
- Weight: ${profile.weight} kg
- Goal: ${profile.goal}
${profile.actualMilk ? `- Actual milk production (real data feedback): ${profile.actualMilk} Liters` : ''}

C) Farm Memory:
${farmMemory ? JSON.stringify(farmMemory, null, 2) : 'No previous farm memory available for this formulation yet.'}

SYSTEM MODULES:
1. OPTIMIZATION ENGINE: Generate BEST ration using linear logic (ME/CP/NDF limits, cost scoring).
2. MILK PREDICTION ENGINE: Compute expected milk, then adjusted milk based on efficiency.
3. FARM LEARNING SYSTEM: Compare predicted vs actual (if provided). Adjust calibration coefficients. 
4. RUMEN SAFETY: Score NDF, roughage ratios.
5. LIMITING FACTOR: Identify what restricts higher yields.
6. DECISION OUTPUT.

Return ONLY a JSON object matching exactly this structure (strictly no markdown):
{
  "ration": [ { "name": "exact ingredient name", "percentage": 0 } ],
  "nutrients": { "cp": 0, "me": 0, "ndf": 0 },
  "milk": { "expected": 0, "adjusted": 0 },
  "rumen_score": 0,
  "limiting_factor": "energy | protein | rumen",
  "cost_per_day": 0,
  "farm_learning": { "energy_efficiency": 0.85, "protein_efficiency": 0.65 },
  "recommendation": "what to improve in Arabic",
  "explanation": "why this ration was selected in Arabic"
}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as AIOptimizedRation;
    }
    throw new Error('Empty response');
  } catch (error) {
    console.error("AI Optimizer Error:", error);
    throw new Error('فشل محرك الذكاء الاصطناعي في تحسين العليقة (Farm Learning).');
  }
}

export async function updatePricesWithAI(ingredients: Ingredient[]): Promise<Ingredient[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('لم يتم العثور على مفتاح API (GEMINI_API_KEY)');
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `أنت خبير في الإرشاد الزراعي وتغذية الحيوان في مصر.
يرجى تحديث أسعار السوق (بالجنيه المصري للكيلو الواحد) للمكونات العلفية التالية، وقيمها الغذائية التقريبية (ME، CP%, و DM%) لتناسب السوق المصري. 
أعد قائمة JSON فقط بنفس بنية البيانات دون أي إضافات، ويجب أن يكون المخرج JSON Array نظيف.
  
المكونات الحالية:
${JSON.stringify(ingredients, null, 2)}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    if (response.text) {
      const updated = JSON.parse(response.text) as Ingredient[];
      // Keep the active state and ID
      return updated.map(upd => {
        const old = ingredients.find(i => i.id === upd.id);
        return {
          ...upd,
          isActive: old ? old.isActive : true,
        };
      });
    }
  } catch (error) {
    console.error("AI Error:", error);
    throw new Error('حدث خطأ أثناء تحديث الأسعار بواسطة الذكاء الاصطناعي.');
  }
  
  return ingredients;
}
