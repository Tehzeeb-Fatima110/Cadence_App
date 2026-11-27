import { Flame } from 'lucide-react';

interface StreakBadgeProps {
  weeks: number;
  compact?: boolean;
}

export function StreakBadge({ weeks, compact = false }: StreakBadgeProps) {
  const isActive = weeks > 0;
  const label = compact ? `${weeks}w` : `${weeks}w streak`;
  const tooltip =
    weeks === 0
      ? 'No consecutive goal weeks yet'
      : `Hit weekly study goal ${weeks} consecutive ${weeks === 1 ? 'week' : 'weeks'}`;

  return (
    <span
      title={tooltip}
      aria-label={tooltip}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[11px] font-mono font-medium tabular-nums whitespace-nowrap shrink-0 ${
        isActive
          ? 'bg-amber-50 border-amber-200/90 text-amber-800'
          : 'bg-slate-100 border-slate-200 text-slate-500'
      }`}
    >
      <Flame
        className={`w-3 h-3 shrink-0 ${isActive ? 'text-amber-600' : 'text-slate-400'}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
