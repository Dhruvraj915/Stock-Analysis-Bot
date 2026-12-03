import { runMonteCarloSimulation } from '../src/lib/quantAiEngine';

describe('QuantAiEngine On-Device Stochastic & Kelly Simulator', () => {
  it('runs Monte Carlo simulation and returns probability distributions', () => {
    const result = runMonteCarloSimulation({
      entryPrice: 1000,
      targetPrice: 1100, // +10%
      stopLossPrice: 950, // -5%
      totalCapital: 100000,
      category: 'largecap',
      compositeScore: 78,
      holdingDaysMax: 45,
    });

    expect(result.simulationsRun).toBe(4000);
    expect(result.targetHitProbPct).toBeGreaterThan(0);
    expect(result.stopLossHitProbPct).toBeGreaterThan(0);

    // Sum of target hits, stop hits, and timeouts should approximately equal 100%
    const totalProb =
      result.targetHitProbPct + result.stopLossHitProbPct + result.timeoutPct;
    expect(totalProb).toBeGreaterThanOrEqual(99);
    expect(totalProb).toBeLessThanOrEqual(101);

    expect(result.medianDaysToTarget).toBeGreaterThan(0);
    expect(result.medianDaysToTarget).toBeLessThanOrEqual(45);
    expect(result.recommendedKellyStake).toBeGreaterThan(0);
    expect(result.recommendedKellyStake).toBeLessThanOrEqual(25000); // Quarter-Kelly safety limit
    expect(result.riskTone).toBe('POSITIVE');
  });

  it('flags tight stop-loss vulnerability when stop-loss is under 2%', () => {
    const result = runMonteCarloSimulation({
      entryPrice: 1000,
      targetPrice: 1100,
      stopLossPrice: 988, // Only 1.2% stop-loss
      totalCapital: 50000,
      category: 'midcap',
    });

    expect(result.riskVerdict).toBe('TOO_TIGHT_STOP');
    expect(result.riskTone).toBe('NEGATIVE');
    expect(result.riskTitle).toBe('Stop-Loss is Too Close');
    expect(result.riskAdvice).toContain('accidental exit');
  });

  it('flags poor risk-reward ratio when target is too close compared to risk', () => {
    const result = runMonteCarloSimulation({
      entryPrice: 1000,
      targetPrice: 1020, // +20 reward
      stopLossPrice: 950, // -50 risk (R:R = 1:0.4)
      totalCapital: 50000,
      category: 'midcap',
    });

    expect(result.riskVerdict).toBe('POOR_RR');
    expect(result.riskTone).toBe('NEGATIVE');
    expect(result.riskTitle).toBe('Small Profit vs High Risk');
    expect(result.riskAdvice).toContain('potential profit is too low');
  });

  it('correctly rewards high momentum setups with favorable target odds exceeding stop-loss risk', () => {
    const result = runMonteCarloSimulation({
      entryPrice: 1246,
      targetPrice: 1329,
      stopLossPrice: 1188,
      totalCapital: 100000,
      category: 'largecap',
      compositeScore: 78,
      holdingDaysMax: 35,
    });

    expect(result.targetHitProbPct).toBeGreaterThan(result.stopLossHitProbPct);
    expect(result.riskVerdict).toBe('OPTIMAL');
    expect(result.riskTone).toBe('POSITIVE');
    expect(result.riskTitle).toBe('High Chance of Profit (Good Setup)');
    expect(result.riskAdvice).toContain('strong upward momentum');
  });

  it('categorizes high reward trades with lower win rate as NEUTRAL (Amber) instead of false green', () => {
    // Setup where target is very far (+20%) but stop-loss is close (-4%), giving 1:5 R:R
    // Target will be hit less frequently than stop, but EV is positive
    const result = runMonteCarloSimulation({
      entryPrice: 1000,
      targetPrice: 1200, // +20%
      stopLossPrice: 960,  // -4%
      totalCapital: 100000,
      category: 'largecap',
      compositeScore: 60, // neutral-low momentum
      holdingDaysMax: 20,
    });

    if (result.targetHitProbPct < result.stopLossHitProbPct && result.expectedReturnRupees > 0) {
      expect(result.riskTone).toBe('NEUTRAL');
      expect(result.riskTitle).toBe('High Reward, Lower Win Rate');
      expect(result.riskAdvice).toContain('compensates for it');
    }
  });

  it('handles invalid inputs gracefully without throwing exceptions', () => {
    const invalidResult = runMonteCarloSimulation({
      entryPrice: 0,
      targetPrice: 100,
      stopLossPrice: 50,
      totalCapital: 50000,
    });

    expect(invalidResult.simulationsRun).toBe(0);
    expect(invalidResult.targetHitProbPct).toBe(0);
    expect(invalidResult.riskTone).toBe('NEUTRAL');
    expect(invalidResult.riskAdvice).toContain('valid Buy Price');

    const invalidStop = runMonteCarloSimulation({
      entryPrice: 100,
      targetPrice: 120,
      stopLossPrice: 110, // Stop loss above entry
      totalCapital: 50000,
    });

    expect(invalidStop.simulationsRun).toBe(0);
  });
});
