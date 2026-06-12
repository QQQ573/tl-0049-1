import { useMemo } from 'react';
import { BuildList } from '../types';
import { calculatePowerBudget, getMarginColor, getMarginLabel, POWER_CONSTANTS } from '../utils/powerBudget';
import { Zap, AlertTriangle, CheckCircle, Gauge } from 'lucide-react';
import { cn } from '../lib/utils';

interface PowerBudgetGaugeProps {
  build: BuildList;
  className?: string;
}

export default function PowerBudgetGauge({ build, className }: PowerBudgetGaugeProps) {
  const budget = useMemo(() => calculatePowerBudget(build), [build]);

  const strokeColor = getMarginColor(budget.level);
  const label = getMarginLabel(budget.level);

  const circumference = 2 * Math.PI * 80;
  const progressPercent = budget.marginPercent !== null ? Math.max(0, Math.min(100, budget.marginPercent)) : 0;
  const dashOffset = circumference - (progressPercent / 100) * circumference;

  const isPulsing = budget.level === 'danger';

  return (
    <div className={cn(
      'bg-slate-800/50 backdrop-blur-sm rounded-xl p-4 border border-slate-700/50',
      className
    )}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-slate-200 flex items-center gap-2">
          <Gauge className="w-4 h-4 text-green-400" />
          功耗余量仪表
        </h2>
        {budget.psuWattage && (
          <span className="text-xs px-2 py-1 rounded-full bg-slate-700/80 text-slate-300">
            PSU {budget.psuWattage}W
          </span>
        )}
      </div>

      <div className="flex flex-col items-center">
        <div className="relative w-48 h-48">
          <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
            <circle
              cx="100"
              cy="100"
              r="80"
              fill="none"
              stroke="#1e293b"
              strokeWidth="16"
            />
            <circle
              cx="100"
              cy="100"
              r="80"
              fill="none"
              stroke={strokeColor}
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={budget.marginPercent !== null ? dashOffset : circumference}
              className={cn(
                'transition-all duration-700 ease-out',
                isPulsing && 'animate-pulse'
              )}
              style={{
                filter: isPulsing
                  ? `drop-shadow(0 0 8px ${strokeColor}) drop-shadow(0 0 16px ${strokeColor})`
                  : `drop-shadow(0 0 4px ${strokeColor}80)`,
              }}
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {budget.marginPercent !== null ? (
              <>
                <div
                  className={cn(
                    'text-4xl font-bold',
                    isPulsing && 'animate-pulse'
                  )}
                  style={{ color: strokeColor }}
                >
                  {budget.marginPercent}%
                </div>
                <div className="text-xs text-slate-400 mt-1">{label}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {budget.marginWatt !== null && (
                    <span>{budget.marginWatt >= 0 ? '+' : ''}{budget.marginWatt}W</span>
                  )}
                </div>
              </>
            ) : (
              <>
                <Zap className="w-10 h-10 text-slate-500" />
                <div className="text-xs text-slate-500 mt-2">请先选择电源</div>
              </>
            )}
          </div>
        </div>

        <div className="w-full mt-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#00d4ff' }} />
              CPU TDP
            </span>
            <span className="text-slate-200 font-medium">{budget.breakdown.cpuTdp}W</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#7c3aed' }} />
              内存
            </span>
            <span className="text-slate-200 font-medium">{budget.breakdown.memory}W</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#06b6d4' }} />
              散热器风扇
            </span>
            <span className="text-slate-200 font-medium">{budget.breakdown.cooler}W</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#ff6b35' }} />
              主板
            </span>
            <span className="text-slate-200 font-medium">{budget.breakdown.motherboard}W</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-500" />
              升级余量
            </span>
            <span className="text-slate-200 font-medium">{budget.breakdown.headroom}W</span>
          </div>
          <div className="pt-2 mt-2 border-t border-slate-700/50 flex items-center justify-between">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Zap className="w-3 h-3" />
              估算功耗
            </span>
            <span className="text-slate-100 font-bold text-sm">
              {budget.totalConsumption}W
              {budget.psuWattage && (
                <span className="text-slate-500 font-normal ml-1">/ {budget.psuWattage}W</span>
              )}
            </span>
          </div>
        </div>

        <div className="w-full mt-4 pt-3 border-t border-slate-700/50">
          <div className="flex items-center gap-2 text-xs">
            {budget.level === 'danger' ? (
              <>
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span className="text-red-300">
                  余量低于 {POWER_CONSTANTS.DANGER_THRESHOLD}%，建议更换更大功率电源
                </span>
              </>
            ) : budget.level === 'warning' ? (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-amber-300">
                  余量偏低（{POWER_CONSTANTS.DANGER_THRESHOLD}%–{POWER_CONSTANTS.WARNING_THRESHOLD}%），注意后续升级
                </span>
              </>
            ) : budget.marginPercent !== null ? (
              <>
                <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />
                <span className="text-green-300">
                  余量充足（{'>'}{POWER_CONSTANTS.WARNING_THRESHOLD}%），可放心使用
                </span>
              </>
            ) : (
              <span className="text-slate-500">
                选择电源后自动计算功耗余量
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
