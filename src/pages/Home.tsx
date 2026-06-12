import { useState, useEffect, useCallback, useRef } from 'react';
import ForceGraph from '@/components/ForceGraph';
import ConfigurationSheet from '@/components/ConfigurationSheet';
import PowerBudgetGauge from '@/components/PowerBudgetGauge';
import { useGraphStore } from '@/store/useGraphStore';
import { Part, PART_CATEGORIES, getCategoryConfig } from '@/types';
import { searchParts } from '@/utils/search';
import { debounce } from '@/utils/debounce';
import { getPriceLevel } from '@/utils/nodeSize';
import { Search, X, Cpu, CircuitBoard, MemoryStick, Zap, Fan, Layers, ChevronDown, ChevronUp } from 'lucide-react';

export default function Home() {
  const [dimensions, setDimensions] = useState({ width: 1200, height: 700 });
  const [selectedPartForCard, setSelectedPartForCard] = useState<Part | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [showLegend, setShowLegend] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    nodes,
    selection,
    setSearchQuery,
    highlightNodes,
    clearHighlight,
  } = useGraphStore();

  const updateDimensions = useCallback(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setDimensions({
        width: Math.max(800, rect.width),
        height: Math.max(500, window.innerHeight - 180),
      });
    }
  }, []);

  const debouncedUpdateDimensions = useRef(
    debounce(updateDimensions, 200)
  ).current;

  useEffect(() => {
    updateDimensions();
    window.addEventListener('resize', debouncedUpdateDimensions);
    return () => {
      window.removeEventListener('resize', debouncedUpdateDimensions);
    };
  }, [updateDimensions, debouncedUpdateDimensions]);

  const handleSearch = useCallback((value: string) => {
    setSearchInput(value);
    setSearchQuery(value);
    if (value.trim()) {
      const results = searchParts(nodes, value);
      highlightNodes(results.map(p => p.id));
    } else {
      clearHighlight();
    }
  }, [nodes, setSearchQuery, highlightNodes, clearHighlight]);

  const handleDoubleClickPart = useCallback((part: Part) => {
    setSelectedPartForCard(part);
  }, []);

  const closeCard = useCallback(() => {
    setSelectedPartForCard(null);
  }, []);

  const categoryIcons: Record<string, typeof Cpu> = {
    cpu: Cpu,
    motherboard: CircuitBoard,
    memory: MemoryStick,
    psu: Zap,
    cooler: Fan,
    chipset: Layers,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
      <div className="max-w-[1600px] mx-auto px-4 py-6">
        <header className="mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                DIY 装机兼容性检测
              </h1>
              <p className="text-slate-400 mt-1">
                拖拽节点调整布局 · 双击查看规格 · 选中 CPU+主板 自动检测兼容性
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="搜索型号、品牌、规格..."
                  value={searchInput}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-72 pl-10 pr-10 py-2.5 bg-slate-800/80 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
                />
                {searchInput && (
                  <button
                    onClick={() => handleSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-700 rounded"
                  >
                    <X className="w-4 h-4 text-slate-400" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </header>

        <div className="flex gap-4 flex-col lg:flex-row">
          <aside className="lg:w-80 space-y-4 shrink-0">
            <ConfigurationSheet />

            <PowerBudgetGauge build={selection} />

            <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 overflow-hidden">
              <button
                onClick={() => setShowLegend(!showLegend)}
                className="w-full p-4 flex items-center justify-between hover:bg-slate-700/30 transition-colors"
              >
                <h2 className="font-semibold text-slate-200 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-purple-400" />
                  图例说明
                </h2>
                {showLegend ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
              </button>
              {showLegend && (
                <div className="px-4 pb-4 space-y-3">
                  {PART_CATEGORIES.map((cat) => {
                    const Icon = categoryIcons[cat.id] || Cpu;
                    return (
                      <div key={cat.id} className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: cat.color + '20', border: `2px solid ${cat.color}` }}
                        >
                          <Icon className="w-4 h-4" style={{ color: cat.color }} />
                        </div>
                        <div>
                          <div className="text-sm font-medium">{cat.name}</div>
                          <div className="text-xs text-slate-400">{cat.id === 'chipset' ? '可折叠/展开' : '点击选择'}</div>
                        </div>
                      </div>
                    );
                  })}
                  <div className="pt-2 border-t border-slate-700/50 space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-0.5 bg-green-500"></div>
                      <span className="text-xs text-slate-300">兼容连接</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-0.5 bg-red-500" style={{ background: 'repeating-linear-gradient(90deg, #ef4444 0 4px, transparent 4px 8px)' }}></div>
                      <span className="text-xs text-slate-300">冲突连接</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full border-2 border-dashed border-slate-500 opacity-50"></div>
                      <span className="text-xs text-slate-300">不兼容配件</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full border-2 border-yellow-400" style={{ boxShadow: '0 0 10px rgba(251, 191, 36, 0.5)' }}></div>
                      <span className="text-xs text-slate-300">已选中</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full border-2 border-pink-400" style={{ boxShadow: '0 0 12px rgba(244, 114, 182, 0.8)' }}></div>
                      <span className="text-xs text-slate-300">搜索匹配</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/30">
              <h3 className="text-xs font-medium text-slate-400 mb-2">操作提示</h3>
              <ul className="text-xs text-slate-500 space-y-1.5">
                <li>• 拖拽节点可重新布局</li>
                <li>• 双击节点查看规格卡片</li>
                <li>• 点击芯片组（六边形）可折叠</li>
                <li>• 点击 CPU/主板 进行兼容性检测</li>
                <li>• 鼠标滚轮缩放图谱</li>
              </ul>
            </div>
          </aside>

          <main className="flex-1" ref={containerRef}>
            <ForceGraph
              key={`${dimensions.width}-${dimensions.height}`}
              width={dimensions.width}
              height={dimensions.height}
              onDoubleClickPart={handleDoubleClickPart}
            />
          </main>
        </div>
      </div>

      {selectedPartForCard && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={closeCard}
        >
          <div
            className="bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div
                    className="w-16 h-16 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: getCategoryConfig(selectedPartForCard.category).color + '20',
                      border: `2px solid ${getCategoryConfig(selectedPartForCard.category).color}`,
                    }}
                  >
                    {(() => {
                      const Icon = categoryIcons[selectedPartForCard.category] || Cpu;
                      return <Icon className="w-8 h-8" style={{ color: getCategoryConfig(selectedPartForCard.category).color }} />;
                    })()}
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-0.5">
                      {getCategoryConfig(selectedPartForCard.category).name}
                    </div>
                    <h2 className="text-xl font-bold text-white">
                      {selectedPartForCard.brand} {selectedPartForCard.name}
                    </h2>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-lg font-semibold text-cyan-400">¥{selectedPartForCard.price}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700 text-slate-300">
                        {getPriceLevel(selectedPartForCard.price)}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={closeCard}
                  className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              {selectedPartForCard.interfaceDiagram && (
                <div className="mb-6">
                  <div className="text-xs font-medium text-slate-400 mb-2">接口示意图</div>
                  <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                    <img
                      src={selectedPartForCard.interfaceDiagram}
                      alt={`${selectedPartForCard.name} 接口示意图`}
                      className="w-full h-40 object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs font-medium text-slate-400 mb-2">详细规格</div>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(selectedPartForCard.specs).map(([key, value]) => (
                    <div
                      key={key}
                      className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50"
                    >
                      <div className="text-xs text-slate-400 capitalize mb-1">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </div>
                      <div className="text-sm font-medium text-slate-200">
                        {Array.isArray(value) ? value.join(', ') : String(value)}
                      </div>
                    </div>
                  ))}
                  {selectedPartForCard.socket && (
                    <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
                      <div className="text-xs text-slate-400 mb-1">插槽</div>
                      <div className="text-sm font-medium text-slate-200">{selectedPartForCard.socket}</div>
                    </div>
                  )}
                  {selectedPartForCard.memoryType && (
                    <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
                      <div className="text-xs text-slate-400 mb-1">支持内存</div>
                      <div className="text-sm font-medium text-slate-200">{selectedPartForCard.memoryType.join(', ')}</div>
                    </div>
                  )}
                  {selectedPartForCard.tdp && (
                    <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
                      <div className="text-xs text-slate-400 mb-1">TDP</div>
                      <div className="text-sm font-medium text-slate-200">{selectedPartForCard.tdp}W</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
