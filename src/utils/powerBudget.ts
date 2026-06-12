import { BuildList, PowerBudgetResult, PowerMarginLevel } from '../types';

export const POWER_CONSTANTS = {
  MEMORY_W: 30,
  COOLER_W: 10,
  MOTHERBOARD_W: 50,
  HEADROOM_W: 200,
  DANGER_THRESHOLD: 15,
  WARNING_THRESHOLD: 30,
} as const;

export const getMarginLevel = (marginPercent: number | null): PowerMarginLevel => {
  if (marginPercent === null) return 'safe';
  if (marginPercent < POWER_CONSTANTS.DANGER_THRESHOLD) return 'danger';
  if (marginPercent < POWER_CONSTANTS.WARNING_THRESHOLD) return 'warning';
  return 'safe';
};

export const calculatePowerBudget = (build: BuildList): PowerBudgetResult => {
  const cpuTdp = build.cpu?.tdp ?? 0;
  const hasMemory = !!build.memory;
  const hasCooler = !!build.cooler;
  const hasMotherboard = !!build.motherboard;

  const memoryW = hasMemory ? POWER_CONSTANTS.MEMORY_W : 0;
  const coolerW = hasCooler ? POWER_CONSTANTS.COOLER_W : 0;
  const motherboardW = hasMotherboard ? POWER_CONSTANTS.MOTHERBOARD_W : 0;
  const headroomW = POWER_CONSTANTS.HEADROOM_W;

  const totalConsumption = cpuTdp + memoryW + coolerW + motherboardW + headroomW;

  const psuWattage = build.psu ? (build.psu.specs.wattage as number) ?? build.psu.tdp ?? null : null;

  let marginWatt: number | null = null;
  let marginPercent: number | null = null;

  if (psuWattage !== null && totalConsumption > 0) {
    marginWatt = psuWattage - totalConsumption;
    marginPercent = Math.round((marginWatt / psuWattage) * 100);
  }

  const level = getMarginLevel(marginPercent);

  return {
    totalConsumption,
    psuWattage,
    marginWatt,
    marginPercent,
    level,
    breakdown: {
      cpuTdp,
      memory: memoryW,
      cooler: coolerW,
      motherboard: motherboardW,
      headroom: headroomW,
    },
  };
};

export const getMarginColor = (level: PowerMarginLevel): string => {
  switch (level) {
    case 'danger':
      return '#ef4444';
    case 'warning':
      return '#f59e0b';
    case 'safe':
      return '#22c55e';
  }
};

export const getMarginLabel = (level: PowerMarginLevel): string => {
  switch (level) {
    case 'danger':
      return '余量不足';
    case 'warning':
      return '余量偏低';
    case 'safe':
      return '余量充足';
  }
};
