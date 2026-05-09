import { useEffect, useRef, useReducer, useCallback } from "react";
import * as d3 from "d3";
import type { GraphNode, GraphEdge } from "@/types/spotify";

interface Props {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selectedId: string | null;
  visitedIds: Set<string>;
  onNodeClick: (node: GraphNode) => void;
}

// D3 mutates link source/target from string IDs to node references after .links() call
type D3Link = d3.SimulationLinkDatum<GraphNode> & { collaborations: number };

const DEPTH_COLORS = ["#e8ff47", "#ff6b35", "#6eb4ff", "#888899"];
const MAX_DEPTH = 3;

function nodeRadius(node: GraphNode) {
  return 14 + (node.popularity / 100) * 16;
}

function depthColor(depth: number) {
  return DEPTH_COLORS[Math.min(depth, MAX_DEPTH)] ?? DEPTH_COLORS[MAX_DEPTH]!;
}

export default function Graph({ nodes, edges, selectedId, visitedIds, onNodeClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<d3.Simulation<GraphNode, D3Link>>();
  const linksRef = useRef<D3Link[]>([]);
  const draggingId = useRef<string | null>(null);
  const mouseDownPos = useRef<{ x: number; y: number } | null>(null);
  const [, forceRender] = useReducer((x: number) => x + 1, 0);

  // Initialize simulation once
  useEffect(() => {
    const w = containerRef.current?.clientWidth ?? 800;
    const h = containerRef.current?.clientHeight ?? 600;

    simRef.current = d3
      .forceSimulation<GraphNode>()
      .force("charge", d3.forceManyBody<GraphNode>().strength(-450))
      .force("center", d3.forceCenter(w / 2, h / 2))
      .force("collide", d3.forceCollide<GraphNode>().radius((d) => nodeRadius(d) + 12))
      .on("tick", () => forceRender());

    return () => { simRef.current?.stop(); };
  }, []);

  // Update simulation whenever graph data changes
  useEffect(() => {
    const sim = simRef.current;
    if (!sim) return;

    // Build D3 link objects (string IDs — D3 resolves them to node refs)
    linksRef.current = edges.map((e) => ({
      source: e.source,
      target: e.target,
      collaborations: e.collaborations,
    }));

    sim.nodes(nodes);
    (sim.force("link") as d3.ForceLink<GraphNode, D3Link> | null)?.links([]);
    sim.force(
      "link",
      d3
        .forceLink<GraphNode, D3Link>(linksRef.current)
        .id((d) => d.id)
        .distance(130)
        .strength(0.4)
    );
    sim.alpha(0.4).restart();
  }, [nodes, edges]);

  // ─── Drag handlers ────────────────────────────────────────────────────────

  const handleNodeMouseDown = useCallback(
    (e: React.MouseEvent, node: GraphNode) => {
      e.stopPropagation();
      mouseDownPos.current = { x: e.clientX, y: e.clientY };
      draggingId.current = node.id;
      node.fx = node.x ?? 0;
      node.fy = node.y ?? 0;
      simRef.current?.alphaTarget(0.15).restart();
    },
    []
  );

  const handleSvgMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (!draggingId.current) return;
    const node = simRef.current?.nodes().find((n) => n.id === draggingId.current);
    if (!node) return;
    const rect = e.currentTarget.getBoundingClientRect();
    node.fx = e.clientX - rect.left;
    node.fy = e.clientY - rect.top;
  }, []);

  const handleNodeMouseUp = useCallback(
    (e: React.MouseEvent, node: GraphNode) => {
      const pos = mouseDownPos.current;
      const moved =
        pos && (Math.abs(e.clientX - pos.x) > 4 || Math.abs(e.clientY - pos.y) > 4);

      if (!moved) {
        onNodeClick(node);
      } else {
        // Release pin after drag
        node.fx = null;
        node.fy = null;
      }

      draggingId.current = null;
      mouseDownPos.current = null;
      simRef.current?.alphaTarget(0);
    },
    [onNodeClick]
  );

  const handleSvgMouseUp = useCallback(() => {
    if (!draggingId.current) return;
    const node = simRef.current?.nodes().find((n) => n.id === draggingId.current);
    if (node) { node.fx = null; node.fy = null; }
    draggingId.current = null;
    simRef.current?.alphaTarget(0);
  }, []);

  // ─── Render ───────────────────────────────────────────────────────────────

  const renderedLinks = linksRef.current as unknown as {
    source: GraphNode;
    target: GraphNode;
    collaborations: number;
  }[];

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <svg
        className="h-full w-full"
        onMouseMove={handleSvgMouseMove}
        onMouseUp={handleSvgMouseUp}
        onMouseLeave={handleSvgMouseUp}
      >
        <defs>
          {nodes.map((node) => (
            <clipPath key={`clip-${node.id}`} id={`clip-${node.id}`}>
              <circle r={nodeRadius(node)} />
            </clipPath>
          ))}
        </defs>

        {/* Edges */}
        <g>
          {renderedLinks.map((link, i) => {
            const sx = link.source?.x ?? 0;
            const sy = link.source?.y ?? 0;
            const tx = link.target?.x ?? 0;
            const ty = link.target?.y ?? 0;
            if (!sx && !tx) return null;
            return (
              <line
                key={i}
                x1={sx}
                y1={sy}
                x2={tx}
                y2={ty}
                stroke="#2a2a38"
                strokeWidth={1 + link.collaborations * 0.5}
                strokeOpacity={0.7}
              />
            );
          })}
        </g>

        {/* Nodes */}
        <g>
          {nodes.map((node) => {
            const x = node.x ?? 0;
            const y = node.y ?? 0;
            const r = nodeRadius(node);
            const color = depthColor(node.depth);
            const isSelected = node.id === selectedId;
            const isVisited = visitedIds.has(node.id);
            const isExpandable = node.depth < MAX_DEPTH && !isVisited;

            return (
              <g
                key={node.id}
                transform={`translate(${x},${y})`}
                style={{ cursor: isExpandable ? "pointer" : "default" }}
                onMouseDown={(e) => handleNodeMouseDown(e, node)}
                onMouseUp={(e) => handleNodeMouseUp(e, node)}
              >
                {/* Selection ring */}
                {isSelected && (
                  <circle r={r + 5} fill="none" stroke={color} strokeWidth={2} opacity={0.5} />
                )}

                {/* Artist image or filled circle */}
                {node.image ? (
                  <>
                    <circle r={r} fill={color} opacity={node.depth === MAX_DEPTH ? 0.3 : 1} />
                    <image
                      href={node.image}
                      x={-r}
                      y={-r}
                      width={r * 2}
                      height={r * 2}
                      clipPath={`url(#clip-${node.id})`}
                      preserveAspectRatio="xMidYMid slice"
                      opacity={node.depth === MAX_DEPTH ? 0.4 : 1}
                    />
                  </>
                ) : (
                  <circle
                    r={r}
                    fill={color}
                    opacity={node.depth === MAX_DEPTH ? 0.3 : 0.9}
                  />
                )}

                {/* Border */}
                <circle
                  r={r}
                  fill="none"
                  stroke={isSelected ? color : "#2a2a38"}
                  strokeWidth={isSelected ? 2.5 : 1}
                />

                {/* Visited indicator */}
                {isVisited && node.depth > 0 && (
                  <circle r={4} cx={r - 2} cy={-r + 2} fill="#e8ff47" />
                )}

                {/* Label */}
                <text
                  y={r + 14}
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fill={node.depth === MAX_DEPTH ? "#444460" : "#999ab0"}
                  style={{ pointerEvents: "none", userSelect: "none" }}
                >
                  {node.name.length > 16 ? node.name.slice(0, 15) + "…" : node.name}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
