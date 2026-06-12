import * as d3 from 'd3';

export type PartCategory = 'cpu' | 'motherboard' | 'memory' | 'psu' | 'cooler' | 'gpu' | 'storage' | 'case' | 'chipset';

export type BuildSlotKey = 'cpu' | 'motherboard' | 'memory' | 'cooler' | 'psu';

export interface Part {
  id: string;
  name: string;
  brand: string;
  category: PartCategory;
  price: number;
  specs: {
    [key: string]: string | number | boolean | string[];
  };
  interfaceDiagram: string;
  chipsetId?: string;
  isChipset?: boolean;
  socket?: string;
  memoryType?: string[];
  tdp?: number;
}

export interface PartRelation {
  id: string;
  source: string;
  target: string;
  type: 'physical' | 'electrical';
  compatible: boolean;
  conflictReason?: string;
}

export interface GraphData {
  nodes: Part[];
  links: PartRelation[];
}

export interface BuildList {
  cpu: Part | null;
  motherboard: Part | null;
  memory: Part | null;
  cooler: Part | null;
  psu: Part | null;
}

export type SelectionState = BuildList;

export interface CompatibilityResult {
  partId: string;
  compatible: boolean;
  conflictReason?: string;
}

export interface D3PartNode extends d3.SimulationNodeDatum, Part {
  fx?: number | null;
  fy?: number | null;
}

export interface D3PartLink extends d3.SimulationLinkDatum<D3PartNode> {
  id: string;
  source: string | D3PartNode;
  target: string | D3PartNode;
  type: 'physical' | 'electrical';
  compatible: boolean;
  conflictReason?: string;
}

export interface PartCategoryConfig {
  id: PartCategory;
  name: string;
  color: string;
  glowColor: string;
  icon: string;
}

export const PART_CATEGORIES: PartCategoryConfig[] = [
  { id: 'cpu', name: 'CPU 处理器', color: '#00d4ff', glowColor: 'rgba(0, 212, 255, 0.6)', icon: 'Cpu' },
  { id: 'motherboard', name: '主板', color: '#ff6b35', glowColor: 'rgba(255, 107, 53, 0.6)', icon: 'CircuitBoard' },
  { id: 'memory', name: '内存', color: '#7c3aed', glowColor: 'rgba(124, 58, 237, 0.6)', icon: 'MemoryStick' },
  { id: 'psu', name: '电源', color: '#10b981', glowColor: 'rgba(16, 185, 129, 0.6)', icon: 'Zap' },
  { id: 'cooler', name: '散热器', color: '#06b6d4', glowColor: 'rgba(6, 182, 212, 0.6)', icon: 'Fan' },
  { id: 'chipset', name: '芯片组', color: '#fbbf24', glowColor: 'rgba(251, 191, 36, 0.6)', icon: 'Layers' },
];

export const getCategoryConfig = (category: PartCategory): PartCategoryConfig => {
  return PART_CATEGORIES.find(c => c.id === category) || PART_CATEGORIES[0];
};

export interface BuildSlotConfig {
  key: BuildSlotKey;
  name: string;
  color: string;
  glowColor: string;
  icon: string;
  placeholder: string;
}

export const BUILD_SLOTS: BuildSlotConfig[] = [
  { key: 'cpu', name: 'CPU 处理器', color: '#00d4ff', glowColor: 'rgba(0, 212, 255, 0.6)', icon: 'Cpu', placeholder: '选择 CPU' },
  { key: 'motherboard', name: '主板', color: '#ff6b35', glowColor: 'rgba(255, 107, 53, 0.6)', icon: 'CircuitBoard', placeholder: '选择主板' },
  { key: 'memory', name: '内存', color: '#7c3aed', glowColor: 'rgba(124, 58, 237, 0.6)', icon: 'MemoryStick', placeholder: '选择内存' },
  { key: 'cooler', name: '散热器', color: '#06b6d4', glowColor: 'rgba(6, 182, 212, 0.6)', icon: 'Fan', placeholder: '选择散热器' },
  { key: 'psu', name: '电源', color: '#10b981', glowColor: 'rgba(16, 185, 129, 0.6)', icon: 'Zap', placeholder: '选择电源' },
];

export const getBuildSlotConfig = (key: BuildSlotKey): BuildSlotConfig => {
  return BUILD_SLOTS.find(s => s.key === key) || BUILD_SLOTS[0];
};

export type PowerMarginLevel = 'danger' | 'warning' | 'safe';

export interface PowerBudgetResult {
  totalConsumption: number;
  psuWattage: number | null;
  marginWatt: number | null;
  marginPercent: number | null;
  level: PowerMarginLevel;
  breakdown: {
    cpuTdp: number;
    memory: number;
    cooler: number;
    motherboard: number;
    headroom: number;
  };
}
