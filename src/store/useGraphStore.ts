import { create } from 'zustand';
import { Part, PartRelation, SelectionState, CompatibilityResult, D3PartNode, BuildSlotKey, PartCategory } from '../types';
import { initialParts } from '../data/parts';
import { initialRelations } from '../data/relations';
import { checkAllCompatibility } from '../utils/compatibility';

const STORAGE_KEY = 'diy-build-draft';

const BUILD_SLOT_CATEGORIES: Record<BuildSlotKey, PartCategory> = {
  cpu: 'cpu',
  motherboard: 'motherboard',
  memory: 'memory',
  cooler: 'cooler',
  psu: 'psu',
};

const isBuildSlotCategory = (cat: PartCategory): cat is BuildSlotKey => {
  return Object.keys(BUILD_SLOT_CATEGORIES).includes(cat);
};

interface PersistedSelection {
  cpuId: string | null;
  motherboardId: string | null;
  memoryId: string | null;
  coolerId: string | null;
  psuId: string | null;
}

const loadPersistedSelection = (parts: Part[]): SelectionState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { cpu: null, motherboard: null, memory: null, cooler: null, psu: null };
    const parsed: PersistedSelection = JSON.parse(raw);
    return {
      cpu: parsed.cpuId ? parts.find(p => p.id === parsed.cpuId) ?? null : null,
      motherboard: parsed.motherboardId ? parts.find(p => p.id === parsed.motherboardId) ?? null : null,
      memory: parsed.memoryId ? parts.find(p => p.id === parsed.memoryId) ?? null : null,
      cooler: parsed.coolerId ? parts.find(p => p.id === parsed.coolerId) ?? null : null,
      psu: parsed.psuId ? parts.find(p => p.id === parsed.psuId) ?? null : null,
    };
  } catch {
    return { cpu: null, motherboard: null, memory: null, cooler: null, psu: null };
  }
};

const persistSelection = (selection: SelectionState) => {
  try {
    const data: PersistedSelection = {
      cpuId: selection.cpu?.id ?? null,
      motherboardId: selection.motherboard?.id ?? null,
      memoryId: selection.memory?.id ?? null,
      coolerId: selection.cooler?.id ?? null,
      psuId: selection.psu?.id ?? null,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // localStorage 写入失败时静默处理
  }
};

interface GraphState {
  nodes: Part[];
  links: PartRelation[];
  selectedPart: Part | null;
  selection: SelectionState;
  searchQuery: string;
  collapsedChipsets: Set<string>;
  compatibilityResults: Map<string, CompatibilityResult>;
  highlightedNodeIds: Set<string>;
  d3Nodes: D3PartNode[];
  setD3Nodes: (nodes: D3PartNode[]) => void;
  setSelectedPart: (part: Part | null) => void;
  setSearchQuery: (query: string) => void;
  selectPart: (part: Part) => void;
  removeFromBuild: (slot: BuildSlotKey) => void;
  clearSelection: () => void;
  toggleChipsetCollapse: (chipsetId: string) => void;
  highlightNodes: (nodeIds: string[]) => void;
  clearHighlight: () => void;
  getVisibleNodes: () => Part[];
  getVisibleLinks: () => PartRelation[];
  recalculateCompatibility: () => void;
  getBuildTotalPrice: () => number;
  getBuildPartIds: () => Set<string>;
}

export const useGraphStore = create<GraphState>((set, get) => {
  const initialSelection = loadPersistedSelection(initialParts);

  return {
    nodes: initialParts,
    links: initialRelations,
    selectedPart: null,
    selection: initialSelection,
    searchQuery: '',
    collapsedChipsets: new Set(),
    compatibilityResults: new Map(),
    highlightedNodeIds: new Set(),
    d3Nodes: [],

    setD3Nodes: (nodes) => set({ d3Nodes: nodes }),

    setSelectedPart: (part) => set({ selectedPart: part }),

    setSearchQuery: (query) => set({ searchQuery: query }),

    selectPart: (part) => {
      if (!isBuildSlotCategory(part.category)) return;
      const state = get();
      const slot = part.category as BuildSlotKey;
      const newSelection = { ...state.selection };
      newSelection[slot] = state.selection[slot]?.id === part.id ? null : part;
      set({ selection: newSelection });
      persistSelection(newSelection);
      setTimeout(() => {
        get().recalculateCompatibility();
      }, 0);
    },

    removeFromBuild: (slot) => {
      const state = get();
      if (!state.selection[slot]) return;
      const newSelection = { ...state.selection, [slot]: null };
      set({ selection: newSelection });
      persistSelection(newSelection);
      setTimeout(() => {
        get().recalculateCompatibility();
      }, 0);
    },

    clearSelection: () => {
      const empty: SelectionState = { cpu: null, motherboard: null, memory: null, cooler: null, psu: null };
      set({ selection: empty, compatibilityResults: new Map() });
      persistSelection(empty);
    },

    toggleChipsetCollapse: (chipsetId) => {
      const state = get();
      const newCollapsed = new Set(state.collapsedChipsets);
      if (newCollapsed.has(chipsetId)) {
        newCollapsed.delete(chipsetId);
      } else {
        newCollapsed.add(chipsetId);
      }
      set({ collapsedChipsets: newCollapsed });
    },

    highlightNodes: (nodeIds) => set({
      highlightedNodeIds: new Set(nodeIds)
    }),

    clearHighlight: () => set({ highlightedNodeIds: new Set() }),

    getVisibleNodes: () => {
      const state = get();
      return state.nodes.filter(node => {
        if (node.chipsetId && state.collapsedChipsets.has(node.chipsetId)) {
          return false;
        }
        return true;
      });
    },

    getVisibleLinks: () => {
      const state = get();
      const visibleNodeIds = new Set(state.getVisibleNodes().map(n => n.id));
      return state.links.filter(link =>
        visibleNodeIds.has(link.source) && visibleNodeIds.has(link.target)
      );
    },

    recalculateCompatibility: () => {
      const state = get();
      const results = checkAllCompatibility(
        state.selection,
        state.nodes
      );
      set({ compatibilityResults: results });
    },

    getBuildTotalPrice: () => {
      const s = get().selection;
      return (s.cpu?.price ?? 0) + (s.motherboard?.price ?? 0) + (s.memory?.price ?? 0) + (s.cooler?.price ?? 0) + (s.psu?.price ?? 0);
    },

    getBuildPartIds: () => {
      const s = get().selection;
      const ids = new Set<string>();
      if (s.cpu) ids.add(s.cpu.id);
      if (s.motherboard) ids.add(s.motherboard.id);
      if (s.memory) ids.add(s.memory.id);
      if (s.cooler) ids.add(s.cooler.id);
      if (s.psu) ids.add(s.psu.id);
      return ids;
    },
  };
});
