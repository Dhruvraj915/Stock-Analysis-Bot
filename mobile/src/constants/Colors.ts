/**
 * Full palette per role, light + dark.
 * Cohesive with Bullvesta brand identity:
 * - Brand Accent (tint): Emerald Green (#10B981 dark / #059669 light)
 * - Dark Canvas: Deep midnight obsidian (#0B0F19 background / #131926 surface)
 * - Light Canvas: Clean slate (#F8FAFC background / #FFFFFF surface)
 */
const light = {
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  border: 'rgba(15, 23, 42, 0.08)',
  gridline: '#E2E8F0',
  baseline: '#CBD5E1',
  tint: '#059669',
  tabIconDefault: '#94A3B8',
  tabIconSelected: '#059669',

  // Categorical (large / mid / small)
  categorical: ['#0284C7', '#9333EA', '#059669'] as const,

  // Status
  good: '#059669',
  warning: '#D97706',
  serious: '#EA580C',
  critical: '#DC2626',
  neutral: '#64748B',

  // Diverging pair (polarity: losses vs gains)
  divergingNeg: '#DC2626',
  divergingPos: '#059669',
  divergingMid: '#F1F5F9',

  successText: '#047857',
};

const dark = {
  text: '#FFFFFF',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  background: '#0B0F19',
  surface: '#131926',
  border: 'rgba(255, 255, 255, 0.08)',
  gridline: 'rgba(255, 255, 255, 0.06)',
  baseline: 'rgba(255, 255, 255, 0.12)',
  tint: '#10B981',
  tabIconDefault: '#64748B',
  tabIconSelected: '#10B981',

  categorical: ['#38BDF8', '#C084FC', '#34D399'] as const,

  good: '#10B981',
  warning: '#F59E0B',
  serious: '#F97316',
  critical: '#EF4444',
  neutral: '#64748B',

  divergingNeg: '#EF4444',
  divergingPos: '#10B981',
  divergingMid: '#1E293B',

  successText: '#10B981',
};

export default { light, dark };
