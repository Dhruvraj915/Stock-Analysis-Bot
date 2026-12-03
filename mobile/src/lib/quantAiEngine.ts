import { CapCategory } from './types';

export interface SimulationResult {
  simulationsRun: number;
  targetHitProbPct: number;       // e.g. 48.4%
  stopLossHitProbPct: number;     // e.g. 31.2%
  timeoutPct: number;             // Neither touched within horizon
  medianDaysToTarget: number;     // e.g. 28 days
  expectedReturnRupees: number;   // Expected EV on the suggested stake
  recommendedKellyStake: number;  // Suggested optimal investment in ₹
  riskVerdict: 'OPTIMAL' | 'FAVORABLE' | 'AGGRESSIVE' | 'TOO_TIGHT_STOP' | 'POOR_RR';
  riskTone: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
  riskTitle: string;
  riskAdvice: string;
}

export interface SimulationParams {
  entryPrice: number;
  targetPrice: number;
  stopLossPrice: number;
  totalCapital: number;
  category?: CapCategory;
  compositeScore?: number;
  holdingDaysMax?: number;
}

/**
 * Standard Box-Muller transform for generating standard normal random numbers N(0, 1).
 */
function randomNormal(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * On-Device Monte Carlo Simulation & Kelly Criterion Risk Engine.
 * Simulates thousands of Geometric Brownian Motion paths to determine target/stop probabilities.
 */
export function runMonteCarloSimulation(params: SimulationParams): SimulationResult {
  const {
    entryPrice,
    targetPrice,
    stopLossPrice,
    totalCapital,
    category = 'midcap',
    compositeScore = 70,
    holdingDaysMax = 45,
  } = params;

  if (entryPrice <= 0 || stopLossPrice <= 0 || stopLossPrice >= entryPrice) {
    return {
      simulationsRun: 0,
      targetHitProbPct: 0,
      stopLossHitProbPct: 0,
      timeoutPct: 0,
      medianDaysToTarget: 0,
      expectedReturnRupees: 0,
      recommendedKellyStake: Math.round((totalCapital * 0.05) / 500) * 500,
      riskVerdict: 'OPTIMAL',
      riskTone: 'NEUTRAL',
      riskTitle: 'Enter Trade Prices',
      riskAdvice: 'Please enter a valid Buy Price and Stop-Loss below your entry to view the AI analysis.',
    };
  }

  const hasTarget = targetPrice > entryPrice;
  const effectiveTarget = hasTarget ? targetPrice : entryPrice * 1.08;

  // Annualized historical volatility calibrated by cap category
  const annualVol =
    category === 'largecap' ? 0.22 :
    category === 'midcap' ? 0.32 : 0.40;
  const dailyVol = annualVol / Math.sqrt(252);

  // Directional drift derived from market baseline (12% CAGR) + composite momentum alpha
  const score = Math.max(40, Math.min(95, compositeScore));
  const annualDrift = 0.12 + Math.max(0, score - 50) * 0.008; // e.g. score 75 -> 32% annual momentum drift
  const dailyDrift = annualDrift / 252;

  const NUM_SIMS = 4000;
  let targetHits = 0;
  let stopHits = 0;
  let timeouts = 0;
  const daysToTargetList: number[] = [];

  for (let s = 0; s < NUM_SIMS; s++) {
    let price = entryPrice;
    let finished = false;

    for (let day = 1; day <= holdingDaysMax; day++) {
      const z = randomNormal();
      const pctChange = dailyDrift - 0.5 * dailyVol * dailyVol + dailyVol * z;
      price = price * Math.exp(pctChange);

      if (price >= effectiveTarget) {
        targetHits++;
        daysToTargetList.push(day);
        finished = true;
        break;
      }
      if (price <= stopLossPrice) {
        stopHits++;
        finished = true;
        break;
      }
    }

    if (!finished) {
      timeouts++;
    }
  }

  const targetProb = targetHits / NUM_SIMS;
  const stopProb = stopHits / NUM_SIMS;
  daysToTargetList.sort((a, b) => a - b);
  const medianDays = daysToTargetList.length > 0
    ? daysToTargetList[Math.floor(daysToTargetList.length / 2)]
    : holdingDaysMax;

  // Fractional Kelly Calculation
  const rewardAmt = effectiveTarget - entryPrice;
  const riskAmt = entryPrice - stopLossPrice;
  const b = Math.max(0.2, rewardAmt / Math.max(0.01, riskAmt)); // Risk:Reward ratio
  const p = Math.max(0.25, Math.min(0.85, targetProb));
  const q = 1 - p;

  const fullKelly = (b * p - q) / b;
  // Conservative Quarter-Kelly sizing capped between 2% and 15% of total capital
  const quarterKelly = Math.max(0.02, Math.min(0.15, fullKelly * 0.25));
  const suggestedStake = Math.max(
    entryPrice,
    Math.round((totalCapital * quarterKelly) / 500) * 500
  );

  const expectedEV = ((targetProb * rewardAmt) - (stopProb * riskAmt)) * (suggestedStake / entryPrice);
  const targetHitProbPct = Math.round(targetProb * 1000) / 10;
  const stopLossHitProbPct = Math.round(stopProb * 1000) / 10;
  const resolvedSims = targetHits + stopHits;
  const resolvedWinRate = resolvedSims > 0 ? (targetHits / resolvedSims) : 0.5;

  // Risk & Volatility Evaluation in plain, simple English
  const stopDistancePct = ((entryPrice - stopLossPrice) / entryPrice) * 100;
  let riskVerdict: SimulationResult['riskVerdict'] = 'OPTIMAL';
  let riskTone: SimulationResult['riskTone'] = 'POSITIVE';
  let riskTitle = '';
  let advice = '';

  if (stopDistancePct < 2.0) {
    riskVerdict = 'TOO_TIGHT_STOP';
    riskTone = 'NEGATIVE';
    riskTitle = 'Stop-Loss is Too Close';
    advice = `Your stop-loss is only ${stopDistancePct.toFixed(1)}% away. Normal daily price swings could easily trigger an accidental exit. Consider giving it a wider cushion.`;
  } else if (hasTarget && b < 1.2) {
    riskVerdict = 'POOR_RR';
    riskTone = 'NEGATIVE';
    riskTitle = 'Small Profit vs High Risk';
    advice = `Your potential profit is too low compared to what you risk losing (1:${b.toFixed(1)}). A good trade should target at least 1.5x more profit than risk.`;
  } else if (targetProb > stopProb && resolvedWinRate >= 0.55) {
    riskVerdict = 'OPTIMAL';
    riskTone = 'POSITIVE';
    riskTitle = 'High Chance of Profit (Good Setup)';
    advice = `This stock shows strong upward momentum. In 4,000 price simulations, it reached your Target (${targetHitProbPct}%) much more often than your Stop-Loss (${stopLossHitProbPct}%). Expected time to target is ~${medianDays} trading days.`;
  } else if (targetProb >= stopProb) {
    riskVerdict = 'FAVORABLE';
    riskTone = 'POSITIVE';
    riskTitle = 'Favorable Trade Setup';
    advice = `Target hit chance (${targetHitProbPct}%) is higher than or equal to stop-loss risk (${stopLossHitProbPct}%). Suggested holding period is around ~${medianDays} trading days.`;
  } else if (expectedEV > 0) {
    riskVerdict = 'FAVORABLE';
    riskTone = 'NEUTRAL';
    riskTitle = 'High Reward, Lower Win Rate';
    advice = `Stop-loss is hit more often (${stopLossHitProbPct}%) than target (${targetHitProbPct}%), but the high reward (1:${b.toFixed(1)}) compensates for it. Keep position sizing conservative.`;
  } else {
    riskVerdict = 'AGGRESSIVE';
    riskTone = 'NEGATIVE';
    riskTitle = 'Caution: Stop-Loss is More Likely';
    advice = `The Target is set far away, so there is a higher chance of hitting your Stop-Loss (${stopLossHitProbPct}%) before reaching your Target (${targetHitProbPct}%). Consider a smaller investment or waiting for a dip.`;
  }

  return {
    simulationsRun: NUM_SIMS,
    targetHitProbPct,
    stopLossHitProbPct,
    timeoutPct: Math.round((timeouts / NUM_SIMS) * 1000) / 10,
    medianDaysToTarget: medianDays,
    expectedReturnRupees: Math.round(expectedEV),
    recommendedKellyStake: suggestedStake,
    riskVerdict,
    riskTone,
    riskTitle,
    riskAdvice: advice,
  };
}
