import { useMemo } from 'react';
import { useGraphStore } from '@/store/useGraphStore';
import { BUILD_SLOTS, getBuildSlotConfig, BuildSlotKey, Part } from '@/types';
import { Cpu, CircuitBoard, MemoryStick, Zap, Fan, X, ShoppingCart, Trash2, ClipboardList } from 'lucide-react';
import { cn } from '@/lib/utils';

const slotIcons: Record<BuildSlotKey, typeof Cpu> = {
  cpu: Cpu,
  motherboard: CircuitBoard,
  memory: MemoryStick,
  cooler: Fan,
  psu: Zap,
};

export default function ConfigurationSheet() {
  const {
    selection,
    removeFromBuild,
    clearSelection,
    getBuildTotalPrice,
    compatibilityResults,
    selectPart,
  } = useGraphStore();

  const totalPrice = useMemo(() => getBuildTotalPrice(), [getBuildTotalPrice]);

  const filledCount = useMemo(() => {
    return BUILD_SLOTS.filter(slot => selection[slot.key] !== null).length;
  }, [selection]);

  const handleTogglePart = (slot: BuildSlotKey, part: Part | null) => {
    if (part) {
      selectPart(part);
    }
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="p-4 border-b border-slate-700/50">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-200 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-yellow-400" />
            配置单
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700/80 text-slate-300">
              {filledCount}/{BUILD_SLOTS.length} 槽位
            </span>
            {filledCount > 0 && (
              <button
                onClick={clearSelection}
                className="text-xs text-slate-400 hover:text-red-400 transition-colors flex items-center gap-1"
                title="清空配置单"
              >
                <Trash2 className="w-3 h-3" />
                清空
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="p-3 space-y-2">
        {BUILD_SLOTS.map((slot) => {
          const config = getBuildSlotConfig(slot.key);
          const Icon = slotIcons[slot.key];
          const part = selection[slot.key];
          const compat = part ? compatibilityResults.get(part.id) : null;
          const isConflict = compat && !compat.compatible;

          return (
            <div
              key={slot.key}
              className={cn(
                'group rounded-lg border transition-all',
                part
                  ? isConflict
                    ? 'bg-red-900/20 border-red-500/40'
                    : 'bg-slate-900/60 border-yellow-500/30 hover:border-yellow-500/50'
                  : 'bg-slate-900/30 border-slate-700/50 border-dashed'
              )}
            >
              <div className="p-3">
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-all',
                      part
                        ? 'shadow-md'
                        : 'opacity-60'
                    )}
                    style={{
                      backgroundColor: part ? config.color + '25' : '#1e293b',
                      border: `2px solid ${part ? config.color : '#334155'}`,
                    }}
                  >
                    <Icon
                      className="w-5 h-5"
                      style={{ color: part ? config.color : '#64748b' }}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'text-xs font-medium',
                          part ? 'text-slate-300' : 'text-slate-500'
                        )}
                      >
                        {config.name}
                      </span>
                      {part && (
                        <button
                          onClick={() => removeFromBuild(slot.key)}
                          className={cn(
                            'p-1 rounded opacity-0 group-hover:opacity-100 transition-all',
                            'hover:bg-red-500/20 text-slate-400 hover:text-red-400'
                          )}
                          title={`移除${config.name}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {part ? (
                      <div className="mt-1">
                        <div
                          className={cn(
                            'text-sm font-medium truncate cursor-pointer',
                            isConflict ? 'text-red-300' : 'text-slate-100 hover:text-yellow-300'
                          )}
                          onClick={() => handleTogglePart(slot.key, part)}
                        >
                          {part.brand} {part.name}
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-slate-400">
                            {part.tdp && `${part.tdp}W`}
                            {part.specs.wattage && `${part.specs.wattage}W`}
                            {part.socket && ` · ${part.socket}`}
                            {part.specs.type && typeof part.specs.type === 'string' && ` · ${part.specs.type}`}
                          </span>
                          <span className="text-xs font-semibold text-cyan-400">
                            ¥{part.price}
                          </span>
                        </div>
                        {isConflict && compat?.conflictReason && (
                          <div className="mt-1.5 text-xs text-red-400 flex items-start gap-1">
                            <span className="shrink-0">⚠</span>
                            <span>{compat.conflictReason}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="mt-1 text-xs text-slate-600 italic">
                        点击图谱中的{config.name}进行选择
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-700/50 bg-slate-900/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-300">
            <ShoppingCart className="w-4 h-4 text-yellow-400" />
            <span className="text-sm font-medium">合计</span>
          </div>
          <div className="text-right">
            <div className={cn(
              'text-xl font-bold',
              totalPrice > 0 ? 'text-yellow-400' : 'text-slate-500'
            )}>
              ¥{totalPrice.toLocaleString()}
            </div>
            {filledCount > 0 && filledCount < BUILD_SLOTS.length && (
              <div className="text-xs text-slate-500 mt-0.5">
                还有 {BUILD_SLOTS.length - filledCount} 项待选
              </div>
            )}
          </div>
        </div>

        {filledCount === BUILD_SLOTS.length && (
          <div className="mt-3 pt-3 border-t border-slate-700/30">
            <div className="flex items-center gap-2 text-xs text-green-400">
              <CheckCircleInline />
              <span>配置清单已完整，可继续调整细节</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CheckCircleInline() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}
