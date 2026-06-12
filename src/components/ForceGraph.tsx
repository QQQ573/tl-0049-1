import { useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';
import { useGraphStore } from '@/store/useGraphStore';
import { getCategoryConfig, D3PartNode, D3PartLink, Part } from '@/types';
import { getNodeRadius } from '@/utils/nodeSize';
import { isPartMatch } from '@/utils/search';

interface ForceGraphProps {
  width: number;
  height: number;
  onDoubleClickPart: (part: Part) => void;
}

type Simulation = d3.Simulation<D3PartNode, D3PartLink>;

export default function ForceGraph({ width, height, onDoubleClickPart }: ForceGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement | null>(null);
  const simulationRef = useRef<Simulation | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const transformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);

  const {
    getVisibleNodes,
    getVisibleLinks,
    selection,
    compatibilityResults,
    highlightedNodeIds,
    searchQuery,
    collapsedChipsets,
    toggleChipsetCollapse,
    selectPart,
    d3Nodes,
    setD3Nodes,
    getBuildPartIds,
  } = useGraphStore();

  const createSimulation = useCallback((nodes: D3PartNode[], links: D3PartLink[]) => {
    const sim = d3.forceSimulation<D3PartNode>(nodes)
      .force('link', d3.forceLink<D3PartNode, D3PartLink>(links)
        .id(d => d.id)
        .distance(d => {
          const sourceNode = typeof d.source === 'object' ? d.source : nodes.find(n => n.id === d.source);
          const targetNode = typeof d.target === 'object' ? d.target : nodes.find(n => n.id === d.target);
          if (sourceNode?.isChipset || targetNode?.isChipset) return 120;
          if (!d.compatible) return 250;
          return 180;
        })
        .strength(d => d.compatible ? 0.6 : 0.2))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide<D3PartNode>().radius(d => getNodeRadius(d.price) + 15));

    return sim;
  }, [width, height]);

  const findNodeCenter = useCallback((nodeId: string): { x: number; y: number } | null => {
    const target = d3Nodes.find(n => n.id === nodeId);
    if (target && typeof target.x === 'number' && typeof target.y === 'number') {
      return { x: target.x, y: target.y };
    }
    return null;
  }, [d3Nodes]);

  const panToNode = useCallback((nodeId: string) => {
    if (!svgRef.current || !zoomRef.current) return;
    const center = findNodeCenter(nodeId);
    if (!center) return;

    const scale = transformRef.current.k;
    const tx = width / 2 - center.x * scale;
    const ty = height / 2 - center.y * scale;
    const newTransform = d3.zoomIdentity.translate(tx, ty).scale(scale);

    d3.select(svgRef.current)
      .transition()
      .duration(800)
      .call(zoomRef.current.transform, newTransform);
  }, [findNodeCenter, width, height]);

  useEffect(() => {
    if (highlightedNodeIds.size > 0) {
      const firstId = Array.from(highlightedNodeIds)[0];
      setTimeout(() => panToNode(firstId), 100);
    }
  }, [highlightedNodeIds, panToNode]);

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');

    defs.append('marker')
      .attr('id', 'arrow-compatible')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 25)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#22c55e');

    defs.append('marker')
      .attr('id', 'arrow-conflict')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 25)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#ef4444');

    const filter = defs.append('filter')
      .attr('id', 'glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');
    filter.append('feGaussianBlur').attr('stdDeviation', '3').attr('result', 'coloredBlur');
    const feMerge = filter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'coloredBlur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on('zoom', (event) => {
        transformRef.current = event.transform;
        g.attr('transform', event.transform);
      });

    zoomRef.current = zoom;
    svg.call(zoom);

    const g = svg.append('g');
    gRef.current = g.node();

    const linksGroup = g.append('g').attr('class', 'links');
    const linkLabelsGroup = g.append('g').attr('class', 'link-labels');
    const nodesGroup = g.append('g').attr('class', 'nodes');

    const visibleNodes = getVisibleNodes();
    const visibleLinks = getVisibleLinks();

    const nodes: D3PartNode[] = visibleNodes.map(p => ({ ...p }));
    const links: D3PartLink[] = visibleLinks.map(r => ({ ...r }));

    setD3Nodes(nodes);

    const simulation = createSimulation(nodes, links);
    simulationRef.current = simulation;

    const link = linksGroup.selectAll('line')
      .data(links)
      .enter()
      .append('line')
      .attr('stroke', d => {
        const src = typeof d.source === 'object' ? d.source.id : d.source;
        const tgt = typeof d.target === 'object' ? d.target.id : d.target;
        const buildIds = getBuildPartIds();
        if (buildIds.has(src) && buildIds.has(tgt)) {
          return '#fbbf24';
        }
        return d.compatible ? '#22c55e' : '#ef4444';
      })
      .attr('stroke-opacity', d => {
        const src = typeof d.source === 'object' ? d.source.id : d.source;
        const tgt = typeof d.target === 'object' ? d.target.id : d.target;
        const buildIds = getBuildPartIds();
        if (buildIds.has(src) && buildIds.has(tgt)) {
          return 1;
        }
        return 0.5;
      })
      .attr('stroke-width', d => {
        const src = typeof d.source === 'object' ? d.source.id : d.source;
        const tgt = typeof d.target === 'object' ? d.target.id : d.target;
        const buildIds = getBuildPartIds();
        if (buildIds.has(src) && buildIds.has(tgt)) {
          return 3.5;
        }
        return d.compatible ? 1.5 : 2;
      })
      .attr('stroke-dasharray', d => {
        const src = typeof d.source === 'object' ? d.source.id : d.source;
        const tgt = typeof d.target === 'object' ? d.target.id : d.target;
        const buildIds = getBuildPartIds();
        if (buildIds.has(src) && buildIds.has(tgt)) {
          return 'none';
        }
        return d.compatible ? 'none' : '8,4';
      });

    const linkLabel = linkLabelsGroup.selectAll('text')
      .data(links.filter(l => !l.compatible && l.conflictReason))
      .enter()
      .append('text')
      .text(d => d.conflictReason || '')
      .attr('font-size', '10px')
      .attr('fill', '#ef4444')
      .attr('text-anchor', 'middle')
      .attr('opacity', 0)
      .attr('pointer-events', 'none')
      .style('text-shadow', '0 0 3px rgba(0,0,0,0.8), 0 0 3px rgba(0,0,0,0.8)');

    const node = nodesGroup.selectAll<SVGGElement, D3PartNode>('g.node')
      .data(nodes, d => d.id)
      .enter()
      .append('g')
      .attr('class', 'node')
      .attr('cursor', d => d.isChipset ? 'pointer' : 'grab')
      .call(d3.drag<SVGGElement, D3PartNode, D3PartNode>()
        .filter((event) => !event.button)
        .on('start', function(event, d) {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on('drag', function(event, d) {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on('end', function(event, d) {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        }));

    node.each(function(d) {
      const group = d3.select(this);
      const config = getCategoryConfig(d.category);
      const radius = getNodeRadius(d.price);

      if (d.isChipset) {
        const isCollapsed = collapsedChipsets.has(d.id);
        group.append('polygon')
          .attr('points', () => {
            const pts: string[] = [];
            for (let i = 0; i < 6; i++) {
              const angle = (Math.PI / 3) * i - Math.PI / 2;
              const x = Math.cos(angle) * (radius + 5);
              const y = Math.sin(angle) * (radius + 5);
              pts.push(`${x},${y}`);
            }
            return pts.join(' ');
          })
          .attr('fill', '#1f2937')
          .attr('stroke', config.color)
          .attr('stroke-width', 2.5)
          .style('filter', `drop-shadow(0 0 8px ${config.glowColor})`);

        group.append('text')
          .text(isCollapsed ? '+' : '−')
          .attr('font-size', '16px')
          .attr('font-weight', 'bold')
          .attr('fill', config.color)
          .attr('text-anchor', 'middle')
          .attr('dy', '-0.2em')
          .attr('pointer-events', 'none');

        group.append('text')
          .text(d.name)
          .attr('font-size', '11px')
          .attr('font-weight', '600')
          .attr('fill', '#e5e7eb')
          .attr('text-anchor', 'middle')
          .attr('dy', '1.3em')
          .attr('pointer-events', 'none');
      } else {
        group.append('circle')
          .attr('r', radius)
          .attr('fill', '#111827')
          .attr('stroke', config.color)
          .attr('stroke-width', 2.5)
          .style('filter', `drop-shadow(0 0 6px ${config.glowColor})`);

        const iconMap: Record<string, string> = {
          cpu: '⚡',
          motherboard: '▦',
          memory: '▤',
          psu: '⚙',
          cooler: '❄',
          chipset: '⬡',
        };
        const iconChar = iconMap[d.category] || '●';
        const fontSize = Math.max(12, Math.min(20, radius * 0.6));

        group.append('text')
          .text(iconChar)
          .attr('font-size', `${fontSize}px`)
          .attr('fill', config.color)
          .attr('text-anchor', 'middle')
          .attr('dy', '-0.3em')
          .attr('pointer-events', 'none');

        group.append('text')
          .text(d.name)
          .attr('font-size', `${Math.max(8, Math.min(11, radius * 0.35))}px`)
          .attr('font-weight', '600')
          .attr('fill', '#f3f4f6')
          .attr('text-anchor', 'middle')
          .attr('dy', '1.2em')
          .attr('pointer-events', 'none');

        if (d.price > 0) {
          group.append('text')
            .text(`¥${d.price}`)
            .attr('font-size', '9px')
            .attr('fill', '#9ca3af')
            .attr('text-anchor', 'middle')
            .attr('dy', '2.5em')
            .attr('pointer-events', 'none');
        }
      }
    });

    node.on('click', function(event, d) {
      event.stopPropagation();
      if (d.isChipset) {
        toggleChipsetCollapse(d.id);
      } else if (['cpu', 'motherboard', 'memory', 'cooler', 'psu'].includes(d.category)) {
        selectPart(d);
      }
    });

    node.on('dblclick', function(event, d) {
      event.stopPropagation();
      if (!d.isChipset) {
        onDoubleClickPart(d as Part);
      }
    });

    node.on('mouseover', function(event, d) {
      const relatedLinkIds = new Set<string>();
      links.forEach(l => {
        const src = typeof l.source === 'object' ? l.source.id : l.source;
        const tgt = typeof l.target === 'object' ? l.target.id : l.target;
        if (src === d.id || tgt === d.id) {
          relatedLinkIds.add(l.id);
        }
      });

      link.attr('stroke-opacity', l => relatedLinkIds.has(l.id) ? 1 : 0.15);
      linkLabel.attr('opacity', l => relatedLinkIds.has(l.id) ? 1 : 0);
      node.attr('opacity', n => {
        if (n.id === d.id) return 1;
        const isConnected = links.some(l => {
          const src = typeof l.source === 'object' ? l.source.id : l.source;
          const tgt = typeof l.target === 'object' ? l.target.id : l.target;
          return (src === d.id && tgt === n.id) || (tgt === d.id && src === n.id);
        });
        return isConnected ? 1 : 0.3;
      });
    });

    node.on('mouseout', function() {
      link.attr('stroke-opacity', 0.5);
      linkLabel.attr('opacity', 0);
      node.attr('opacity', 1);
    });

    simulation.on('tick', () => {
      link
        .attr('x1', d => typeof d.source === 'object' ? (d.source.x || 0) : 0)
        .attr('y1', d => typeof d.source === 'object' ? (d.source.y || 0) : 0)
        .attr('x2', d => typeof d.target === 'object' ? (d.target.x || 0) : 0)
        .attr('y2', d => typeof d.target === 'object' ? (d.target.y || 0) : 0);

      linkLabel
        .attr('x', d => {
          const sx = typeof d.source === 'object' ? (d.source.x || 0) : 0;
          const tx = typeof d.target === 'object' ? (d.target.x || 0) : 0;
          return (sx + tx) / 2;
        })
        .attr('y', d => {
          const sy = typeof d.source === 'object' ? (d.source.y || 0) : 0;
          const ty = typeof d.target === 'object' ? (d.target.y || 0) : 0;
          return (sy + ty) / 2 - 8;
        });

      node.attr('transform', d => `translate(${d.x || 0},${d.y || 0})`);

      setD3Nodes([...nodes]);
    });

    svg.on('click', () => {
      // 空点击不做任何操作
    });

    return () => {
      simulation.stop();
    };
  }, [getVisibleNodes, getVisibleLinks, createSimulation, collapsedChipsets, onDoubleClickPart, selectPart, toggleChipsetCollapse, setD3Nodes, getBuildPartIds]);

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    const nodes = svg.selectAll<SVGGElement, D3PartNode>('g.node');
    const links = svg.selectAll<SVGLineElement, D3PartLink>('line');

    const buildIds = getBuildPartIds();
    const hasBuild = buildIds.size > 0;

    links.each(function(d) {
      const line = d3.select(this);
      const src = typeof d.source === 'object' ? d.source.id : d.source;
      const tgt = typeof d.target === 'object' ? d.target.id : d.target;
      const bothInBuild = buildIds.has(src) && buildIds.has(tgt);

      if (bothInBuild) {
        line
          .attr('stroke', '#fbbf24')
          .attr('stroke-opacity', 1)
          .attr('stroke-width', 3.5)
          .attr('stroke-dasharray', 'none')
          .style('filter', 'drop-shadow(0 0 6px rgba(251, 191, 36, 0.7))');
      } else {
        line
          .attr('stroke', d.compatible ? '#22c55e' : '#ef4444')
          .attr('stroke-opacity', 0.5)
          .attr('stroke-width', d.compatible ? 1.5 : 2)
          .attr('stroke-dasharray', d.compatible ? 'none' : '8,4')
          .style('filter', null);
      }
    });

    nodes.each(function(d) {
      const group = d3.select(this);
      const compat = compatibilityResults.get(d.id);
      const isIncompatible = compat && !compat.compatible;
      const isHighlighted = highlightedNodeIds.has(d.id) || (searchQuery && isPartMatch(d as Part, searchQuery));
      const isSelected = (
        selection.cpu?.id === d.id ||
        selection.motherboard?.id === d.id ||
        selection.memory?.id === d.id ||
        selection.cooler?.id === d.id ||
        selection.psu?.id === d.id
      );
      const inBuild = buildIds.has(d.id);

      const circle = group.select('circle');
      const polygon = group.select('polygon');

      if (isIncompatible && !d.isChipset) {
        circle.attr('stroke', '#9ca3af').attr('stroke-dasharray', '4,3');
        polygon.attr('stroke', '#9ca3af');
        group.attr('opacity', 0.45);
        group.style('filter', null);
      } else if (isSelected) {
        circle.attr('stroke', '#fbbf24').attr('stroke-width', 4);
        polygon.attr('stroke', '#fbbf24').attr('stroke-width', 4);
        group.attr('opacity', 1);
        group.style('filter', 'drop-shadow(0 0 10px rgba(251, 191, 36, 0.7))');
      } else if (isHighlighted) {
        circle.attr('stroke', '#f472b6').attr('stroke-width', 3.5);
        polygon.attr('stroke', '#f472b6');
        group.attr('opacity', 1);
        group.style('filter', 'drop-shadow(0 0 12px rgba(244, 114, 182, 0.8))');
      } else {
        const config = getCategoryConfig(d.category);
        circle.attr('stroke', config.color).attr('stroke-width', 2.5).attr('stroke-dasharray', null);
        polygon.attr('stroke', config.color).attr('stroke-width', 2.5).attr('stroke-dasharray', null);
        if (inBuild) {
          group.attr('opacity', 1);
          group.style('filter', 'drop-shadow(0 0 6px rgba(251, 191, 36, 0.4))');
        } else if (hasBuild && !d.isChipset) {
          group.attr('opacity', 0.35);
          group.style('filter', null);
        } else {
          group.attr('opacity', 1);
          group.style('filter', null);
        }
      }
    });
  }, [compatibilityResults, highlightedNodeIds, searchQuery, selection, getBuildPartIds]);

  return (
    <svg
      ref={svgRef}
      width={width}
      height={height}
      className="bg-slate-950 rounded-xl"
      style={{ background: 'radial-gradient(ellipse at center, #0f172a 0%, #020617 100%)' }}
    />
  );
}
