import { Part, CompatibilityResult, BuildList } from '../types';

export const checkCompatibility = (
  build: BuildList,
  part: Part
): CompatibilityResult => {
  const { cpu, motherboard } = build;

  if (!cpu && !motherboard) {
    return { partId: part.id, compatible: true };
  }

  if (cpu && motherboard && (part.id === cpu.id || part.id === motherboard.id)) {
    if (cpu.socket !== motherboard.socket) {
      return {
        partId: part.id,
        compatible: false,
        conflictReason: `CPU 插槽 ${cpu.socket} 与主板插槽 ${motherboard.socket} 不匹配`
      };
    }
  }

  if (part.category === 'memory') {
    const memoryType = part.specs.type as string;
    if (cpu && !cpu.memoryType?.includes(memoryType)) {
      return {
        partId: part.id,
        compatible: false,
        conflictReason: `该 CPU 仅支持 ${cpu.memoryType?.join('/')} 内存`
      };
    }
    if (motherboard && !motherboard.memoryType?.includes(memoryType)) {
      return {
        partId: part.id,
        compatible: false,
        conflictReason: `该主板仅支持 ${motherboard.memoryType?.join('/')} 内存`
      };
    }
  }

  if (part.category === 'cooler' && cpu) {
    const coolerSockets = part.specs.socketSupport as unknown as string[];
    if (cpu.socket && !coolerSockets.includes(cpu.socket)) {
      return {
        partId: part.id,
        compatible: false,
        conflictReason: `散热器不支持 ${cpu.socket} 插槽`
      };
    }
    const coolerTdp = part.specs.tdpRating as number;
    if (cpu.tdp && coolerTdp < cpu.tdp) {
      return {
        partId: part.id,
        compatible: false,
        conflictReason: `散热器 TDP(${coolerTdp}W) 不足以压制 CPU TDP(${cpu.tdp}W)`
      };
    }
  }

  if (part.category === 'psu' && cpu) {
    const psuWattage = part.specs.wattage as number;
    const estimatedTotal = (cpu.tdp || 0) + 30 + 10 + 50 + 200;
    if (psuWattage < estimatedTotal) {
      return {
        partId: part.id,
        compatible: false,
        conflictReason: `电源功率不足，建议 ${estimatedTotal}W 以上`
      };
    }
  }

  return { partId: part.id, compatible: true };
};

export const checkAllCompatibility = (
  build: BuildList,
  parts: Part[]
): Map<string, CompatibilityResult> => {
  const results = new Map<string, CompatibilityResult>();
  parts.forEach(part => {
    results.set(part.id, checkCompatibility(build, part));
  });
  return results;
};
