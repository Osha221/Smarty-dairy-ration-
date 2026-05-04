export type AnimalType = 'cow' | 'buffalo';
export type ProductionGoal = 'milk' | 'growth' | 'maintenance' | 'pregnancy';

export interface AnimalProfile {
  type: AnimalType;
  weight: number;
  ageValue: number;
  ageUnit: 'days' | 'weeks' | 'months' | 'years';
  goal: ProductionGoal;
  count: number;
}

export interface CalibrationFactors {
  energyEfficiency: number;
  proteinEfficiency: number;
  rumenSensitivity: number;
}

export type FeedType = 'roughage' | 'concentrate';

export interface Ingredient {
  id: string;
  name: string;
  type: FeedType;
  price: number;
  me: number; // Mcal/kg DM
  cp: number; // % DM
  dm: number; // % As-Fed
  ndf: number; // % DM (Neutral Detergent Fiber)
  isActive: boolean;
}

export interface FormulationResult {
  ingredientId: string;
  name: string;
  percentageDM: number;
  percentageAsFed: number;
  amountAsFedKg: number;
  amountAsFedGrams: number;
  costEGPPerHead: number;
}

export interface DecisionSummary {
  limitingFactor: string;
  performanceStatus: string;
  recommendation: string;
}

export interface FormulationReport {
  results: FormulationResult[];
  totalDMI: number;
  suppliedCP: number; // %
  suppliedME: number; // Mcal/kg 
  targetCP: number;
  targetME: number;
  suppliedNDF: number; // %
  costPerHead: number;
  totalHerdCost: number;
  milkPrediction: {
    expectedLiters: number;
    adjustedLiters: number;
  };
  decisionSummary: DecisionSummary;
}

// Farm Memory Models
export interface FarmRecord {
  id?: number;
  farmId: string;
  date: string;
  animalType: string;
  count: number;
  actualMilk: number | null;
  predictedMilk: number;
  dmi: number;
  cp: number;
  me: number;
  ndf: number;
  costPerDay: number;
}

export interface FarmSettings {
  farmId: string;
  factors: CalibrationFactors;
}
