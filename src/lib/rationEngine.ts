import { AnimalProfile, FormulationReport, Ingredient, FeedType, FormulationResult, CalibrationFactors } from '../types';

export function calculateRation(
  profile: AnimalProfile, 
  allIngredients: Ingredient[], 
  factors: CalibrationFactors = { energyEfficiency: 0.85, proteinEfficiency: 0.65, rumenSensitivity: 1.0 }
): FormulationReport {
  const activeIngredients = allIngredients.filter(i => i.isActive);

  if (activeIngredients.length === 0) {
    return buildEmptyReport();
  }

  // 1. Determine Targets (Heuristic NRC/INRA Approximate)
  let dmiRatio = 0.02; // relative to weight
  let targetCP = 10;
  let targetME = 1.8;
  let baseRoughageRatio = 0.5;

  const isCow = profile.type === 'cow';

  switch (profile.goal) {
    case 'milk':
      dmiRatio = isCow ? 0.035 : 0.03;
      targetCP = isCow ? 16.5 : 15.5;
      targetME = isCow ? 2.6 : 2.5;
      baseRoughageRatio = 0.4;
      break;
    case 'growth':
      dmiRatio = 0.025;
      targetCP = isCow ? 14 : 13.5;
      targetME = isCow ? 2.3 : 2.2;
      baseRoughageRatio = 0.5;
      break;
    case 'pregnancy':
      dmiRatio = 0.02;
      targetCP = isCow ? 12 : 11;
      targetME = isCow ? 2.0 : 1.9;
      baseRoughageRatio = 0.7;
      break;
    case 'maintenance':
      dmiRatio = 0.018;
      targetCP = isCow ? 10 : 9.5;
      targetME = isCow ? 1.8 : 1.7;
      baseRoughageRatio = 0.8;
      break;
  }

  // Buffalo adjustments
  if (!isCow) {
    baseRoughageRatio = Math.min(0.9, baseRoughageRatio + 0.1); // Buffalo handles more roughage
  }

  const totalDMI = profile.weight * dmiRatio; // Kg

  const roughages = activeIngredients.filter(i => i.type === 'roughage');
  const concentrates = activeIngredients.filter(i => i.type === 'concentrate');

  if (roughages.length === 0) {
    baseRoughageRatio = 0;
  }
  if (concentrates.length === 0) {
    baseRoughageRatio = 1;
  }

  // Allocate DM
  let roughageDMI = totalDMI * baseRoughageRatio;
  let concDMI = totalDMI - roughageDMI;
  
  const dmiAllocation = new Map<string, number>();

  // Distribute roughage evenly
  if (roughages.length > 0) {
    const dmiPerRoughage = roughageDMI / roughages.length;
    roughages.forEach(r => dmiAllocation.set(r.id, dmiPerRoughage));
  }

  // Calculate required CP from concentrates
  let currentCPkg = 0;
  roughages.forEach(r => {
    currentCPkg += (dmiAllocation.get(r.id) || 0) * (r.cp / 100);
  });

  const targetCPkg = totalDMI * (targetCP / 100);
  let missingCPkg = targetCPkg - currentCPkg;

  if (concentrates.length > 0) {
    // Split concentrates by protein vs energy
    const proteinFeeds = concentrates.filter(c => c.cp >= 18);
    const energyFeeds = concentrates.filter(c => c.cp < 18);

    if (proteinFeeds.length > 0 && energyFeeds.length > 0) {
      // Average CP of protein feeds and energy feeds
      const avgProtCP = proteinFeeds.reduce((sum, f) => sum + f.cp, 0) / proteinFeeds.length;
      const avgEneCP = energyFeeds.reduce((sum, f) => sum + f.cp, 0) / energyFeeds.length;

      const requiredConcCP_Percentage = (missingCPkg / concDMI) * 100;

      // Pearson's square to mix energy and protein feeds
      let protRatio = 0;
      if (requiredConcCP_Percentage >= avgProtCP) {
        protRatio = 1;
      } else if (requiredConcCP_Percentage <= avgEneCP) {
        protRatio = 0;
      } else {
        protRatio = (requiredConcCP_Percentage - avgEneCP) / (avgProtCP - avgEneCP);
      }

      const protDMI = concDMI * protRatio;
      const eneDMI = concDMI - protDMI;

      proteinFeeds.forEach(f => dmiAllocation.set(f.id, protDMI / proteinFeeds.length));
      energyFeeds.forEach(f => dmiAllocation.set(f.id, eneDMI / energyFeeds.length));
    } else {
      // Distribute evenly among whatever is available
      const dmiPerConc = concDMI / concentrates.length;
      concentrates.forEach(c => dmiAllocation.set(c.id, dmiPerConc));
    }
  }

  // Final evaluation
  const results: FormulationResult[] = [];
  let totalCostPerHead = 0;
  let finalCPkg = 0;
  let finalME = 0;

  let totalAsFedKg = 0;

  activeIngredients.forEach(ing => {
    const dmAmount = dmiAllocation.get(ing.id) || 0;
    if (dmAmount > 0) {
      const asFedAmount = dmAmount / (ing.dm / 100);
      const cost = asFedAmount * ing.price;
      
      finalCPkg += dmAmount * (ing.cp / 100);
      finalME += dmAmount * ing.me;
      totalCostPerHead += cost;
      totalAsFedKg += asFedAmount;

      results.push({
        ingredientId: ing.id,
        name: ing.name,
        percentageDM: (dmAmount / totalDMI) * 100,
        percentageAsFed: 0, // calc next
        amountAsFedKg: asFedAmount,
        amountAsFedGrams: asFedAmount * 1000,
        costEGPPerHead: cost
      });
    }
  });

  results.forEach(r => {
    r.percentageAsFed = (r.amountAsFedKg / totalAsFedKg) * 100;
  });

  const suppliedCP = (finalCPkg / totalDMI) * 100; // purely % of DM
  const suppliedME_Density = finalME / totalDMI; // Mcal / kg DM

  // --- 2. Advanced Metrics: Rumen Health ---
  let totalNDF_kg = 0;
  let roughageDM_kg = 0;
  
  activeIngredients.forEach(ing => {
    const dmAmount = dmiAllocation.get(ing.id) || 0;
    if (dmAmount > 0) {
      if (ing.ndf) totalNDF_kg += (dmAmount * (ing.ndf / 100));
      if (ing.type === 'roughage') roughageDM_kg += dmAmount;
    }
  });

  const ndfPercentage = (totalNDF_kg / totalDMI) * 100;
  const actualRoughageRatio = (roughageDM_kg / totalDMI) * 100;
  
  let acidosisRisk: 'Low' | 'Medium' | 'High' = 'Low';
  let fiberStatus = 'متوازن';
  let rumenScore = 100;

  if (ndfPercentage < 25 || actualRoughageRatio < 35) {
    acidosisRisk = 'High';
    fiberStatus = 'خطر الحموضة مرتفع (نقص في الألياف الفعالة)';
    rumenScore = 40 + (ndfPercentage); // Very low score
  } else if (ndfPercentage > 45) {
    acidosisRisk = 'Low';
    fiberStatus = 'ألياف عالية (قد يحد من الاستهلاك)';
    rumenScore = Math.max(50, 100 - (ndfPercentage - 45) * 2);
  } else if (ndfPercentage < 30) {
    acidosisRisk = 'Medium';
    fiberStatus = 'حد أدنى من الألياف';
    rumenScore = 75;
  } else {
    rumenScore = 95; // Optimal
  }

  // --- 3. Advanced Metrics: Integrated Milk Prediction Model ---
  let expectedLiters = 0;
  let adjustedLiters = 0;
  let limitingFactor: 'Energy' | 'Protein' | 'Balanced' | 'Rumen Condition' | 'None' = 'None';
  let confidence: 'High' | 'Medium' | 'Low' = 'Medium';
  let costEfficiencyStatus: 'Excellent' | 'Good' | 'Expensive' | 'N/A' = 'N/A';
  let costMessage = 'غير متاح';
  let costPerLiter = 0;

  if (profile.goal === 'milk') {
    // 1. Maintenance Calculation
    const maintME = profile.weight ** 0.75 * (isCow ? 0.122 : 0.14) * 1.1; // +10% activity
    const maintCP_grams = profile.weight * (isCow ? 0.8 : 0.9);
    
    // 2. Available for Milk Calculation
    const availME = finalME - maintME;
    const availCP_grams = (finalCPkg * 1000) - maintCP_grams;

    if (availME > 0 && availCP_grams > 0) {
      const mePerLiter = isCow ? 0.75 : 1.1; 
      const cpPerLiter = isCow ? 85 : 110;   
      
      const potentialLitersME = (availME * factors.energyEfficiency) / mePerLiter;
      const potentialLitersCP = (availCP_grams * factors.proteinEfficiency) / cpPerLiter;

      expectedLiters = Math.max(0, Math.min(potentialLitersME, potentialLitersCP));

      // 3. Rumen Penalty Factor (Calibrated)
      // If rumen score is low, milk fat drops and absolute yield suffers limits
      const rumenPenaltyFactor = Math.max(0.5, 1 - (((100 - rumenScore) / 100) * factors.rumenSensitivity)); 
      adjustedLiters = expectedLiters * rumenPenaltyFactor;

      // Determine the real limiting factor
      if (rumenPenaltyFactor < 0.85) {
        limitingFactor = 'Rumen Condition';
      } else if (Math.abs(potentialLitersME - potentialLitersCP) < 2) {
        limitingFactor = 'Balanced';
      } else if (potentialLitersME < potentialLitersCP) {
        limitingFactor = 'Energy';
      } else {
        limitingFactor = 'Protein';
      }

      if (adjustedLiters < 5 || acidosisRisk === 'High') {
        confidence = 'Low';
      } else if (activeIngredients.some(i => !i.ndf || i.ndf === 0)) {
         // Missing NDF data impacts confidence
        confidence = 'Medium';
      } else {
        confidence = 'High';
      }
      
      // Cost Efficiency Calculation
      costPerLiter = totalCostPerHead / adjustedLiters;
      if (costPerLiter < (isCow ? 8 : 12)) {
         costEfficiencyStatus = 'Excellent';
         costMessage = 'تكلفة اللتر ممتازة واقتصادية جداً.';
      } else if (costPerLiter < (isCow ? 13 : 18)) {
         costEfficiencyStatus = 'Good';
         costMessage = 'تكلفة معتدلة ومناسبة لأسعار السوق.';
      } else {
         costEfficiencyStatus = 'Expensive';
         costMessage = 'التركيبة تعتبر مُكلفة جداً مقارنةً بإنتاج اللبن.';
      }

      let recommendation = 'التركيبة متوازنة بشكل مثالي و ممتازة لتحقيق الإنتاج المطلوب.';
      if (acidosisRisk === 'High') {
         recommendation = 'خطر الحموضة مرتفع جداً: يجب زيادة الألياف (دريس/قش) فوراً لحفظ صحة الكرش وتجنب نزيف الخسائر.';
      } else if (limitingFactor === 'Energy') {
         recommendation = costEfficiencyStatus === 'Expensive' && costPerLiter > 0
            ? 'التركيبة مكلفة بسبب نقص الطاقة: يرجى إضافة مصادر طاقة رخيصة كسيلاج الذرة لزيادة اللبن وخفض تكلفة اللتر.'
            : 'نقص الطاقة يحد من الإنتاج: إضافة مصدر نشوي (ذرة) سيرفع سقف اللبن مباشرة.';
      } else if (limitingFactor === 'Protein') {
         recommendation = 'نقص البروتين يحد من الإنتاج: يجب إدخال مصدر بروتيني غني (كسب صويا) لرفع عجلة الحليب.';
      } else if (acidosisRisk === 'Low' && ndfPercentage > 45) {
         recommendation = 'نسبة الألياف مرتفعة وقد يمتلئ الكرش قبل الشبع الكامل، ينصح بتقليل القش قليلاً وإعطاء مساحة للمركزات.';
      }

      const performanceMsg = costEfficiencyStatus === 'Excellent' ? 'كفاءة اقتصادية وإنتاجية ممتازة' 
         : costEfficiencyStatus === 'Good' ? 'أداء اقتصادي معقول' 
         : 'التركيبة مكلفة مقابل العائد الإنتاجي';

      return {
        results: results.sort((a,b) => b.percentageAsFed - a.percentageAsFed),
        totalDMI,
        suppliedCP,
        suppliedME: suppliedME_Density,
        targetCP,
        targetME,
        suppliedNDF: ndfPercentage,
        costPerHead: totalCostPerHead,
        totalHerdCost: totalCostPerHead * profile.count,
        milkPrediction: {
          expectedLiters,
          adjustedLiters
        },
        decisionSummary: {
          limitingFactor: limitingFactor === 'Rumen Condition' ? 'صحة الكرش' : limitingFactor === 'Energy' ? 'الطاقة' : limitingFactor === 'Protein' ? 'البروتين' : 'متوازن',
          performanceStatus: acidosisRisk === 'High' ? 'خطر صحي للقطيع' : performanceMsg,
          recommendation,
          confidence
        }
      };

    } else {
      return {
        results: results.sort((a,b) => b.percentageAsFed - a.percentageAsFed),
        totalDMI,
        suppliedCP,
        suppliedME: suppliedME_Density,
        targetCP,
        targetME,
        suppliedNDF: ndfPercentage,
        costPerHead: totalCostPerHead,
        totalHerdCost: totalCostPerHead * profile.count,
        milkPrediction: { expectedLiters: 0, adjustedLiters: 0 },
        decisionSummary: {
          limitingFactor: availME <= 0 ? 'الطاقة' : 'البروتين',
          performanceStatus: 'ضعف عام لا يصلح للإنتاج',
          recommendation: `العليقة بالكاد تغطي الحافظة. قم بزيادة مكونات ${availME <= 0 ? 'الطاقة' : 'البروتين'} بشدة لدفع الحيوان للإنتاج.`,
          confidence: 'Low'
        }
      };
    }
  }

  // Fallback for non-milk goals
  return {
    results: results.sort((a,b) => b.percentageAsFed - a.percentageAsFed),
    totalDMI,
    suppliedCP,
    suppliedME: suppliedME_Density,
    targetCP,
    targetME,
    suppliedNDF: ndfPercentage,
    costPerHead: totalCostPerHead,
    totalHerdCost: totalCostPerHead * profile.count,
    milkPrediction: { expectedLiters: 0, adjustedLiters: 0 },
    decisionSummary: {
      limitingFactor: 'Not Lactating',
      performanceStatus: 'أداء غير الحليب',
      recommendation: ndfPercentage < 25 ? 'لابد من رفع نسبة المالئة لحفظ صحة الكرش' : 'التركيبة مناسبة لهدف البقاء والنمو.',
      confidence: 'Medium'
    }
  };
}

export function buildEmptyReport(): FormulationReport {
  return {
    results: [],
    totalDMI: 0,
    suppliedCP: 0,
    suppliedME: 0,
    targetCP: 0,
    targetME: 0,
    suppliedNDF: 0,
    costPerHead: 0,
    totalHerdCost: 0,
    milkPrediction: { expectedLiters: 0, adjustedLiters: 0 },
    decisionSummary: {
      limitingFactor: 'None',
      performanceStatus: 'Invalid Data',
      recommendation: 'قم بتفعيل مكونات علفية من القائمة للبدء في الحساب.'
    }
  };
}

export function calibrateSystem(actualMilk: number, report: FormulationReport, currentFactors: CalibrationFactors): CalibrationFactors {
  if (!report || actualMilk <= 0 || report.milkPrediction.adjustedLiters <= 0) return currentFactors;
  
  const predicted = report.milkPrediction.adjustedLiters;
  const errorRatio = actualMilk / predicted; // e.g. 14 / 16.5 = 0.84
  
  // Dampen the adjustment (Self-learning loop)
  const learningRate = 0.2; 
  const adjustment = 1 + ((errorRatio - 1) * learningRate);

  const newFactors = { ...currentFactors };

  // Only adjust the factor that was actually limiting the production
  if (report.milkPrediction.limitingFactor === 'Energy' || report.milkPrediction.limitingFactor === 'Balanced') {
    newFactors.energyEfficiency = Math.max(0.4, Math.min(1.0, currentFactors.energyEfficiency * adjustment));
  }
  if (report.milkPrediction.limitingFactor === 'Protein' || report.milkPrediction.limitingFactor === 'Balanced') {
    newFactors.proteinEfficiency = Math.max(0.4, Math.min(1.0, currentFactors.proteinEfficiency * adjustment));
  }
  if (report.milkPrediction.limitingFactor === 'Rumen Condition') {
      // If predicting too high but rumen was the limit, it means rumen penalty isn't strong enough.
      // So we INCREASE sensitivity to rumen health mapping. (Or decrease if actual > predicted).
      newFactors.rumenSensitivity = Math.max(0.5, Math.min(2.0, currentFactors.rumenSensitivity * (2 - adjustment)));
  }

  return newFactors;
}
