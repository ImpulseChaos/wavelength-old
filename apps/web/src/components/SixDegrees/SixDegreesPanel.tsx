import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useArtistStore } from "@/store/artistStore";
import { useGraphExpansion } from "@/hooks/useSixDegrees";
import type { SpotifyArtist, GraphNode, GraphEdge } from "@/types/spotify";
import Graph from "./Graph";
import ArtistSearch from "./ArtistSearch";

const MAX_DEPTH = 3;

function artistToNode(artist: SpotifyArtist, depth: number): GraphNode {
  const img = artist.images[Math.floor(artist.images.length / 2)]?.url ?? "";
  return {
    id: artist.id,
    name: artist.name,
    image: img,
    popularity: artist.popularity,
    depth,
  };
}

export default function SixDegreesPanel() {
  const { graphOriginArtist, setGraphOrigin, setSelectedArtist } = useArtistStore();

  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedArtistInfo, setSelectedArtistInfo] = useState<SpotifyArtist | null>(null);
  const [isExpanding, setIsExpanding] = useState(false);

  const { mutateAsync: expand } = useGraphExpansion();

  // Expand a node: fetch related artists and merge into graph
  const expandNode = useCallback(
    async (artistId: string, depth: number, allArtists: Map<string, SpotifyArtist>) => {
      if (visited.has(artistId) || depth >= MAX_DEPTH) return;

      setIsExpanding(true);
      setVisited((v) => new Set([...v, artistId]));

      try {
        const { artist, relatedArtists } = await expand(artistId);
        allArtists.set(artist.id, artist);
        relatedArtists.forEach((a) => allArtists.set(a.id, a));

        const newNodes = relatedArtists
          .filter((a) => !nodes.find((n) => n.id === a.id))
          .map((a) => artistToNode(a, depth + 1));

        const newEdges = relatedArtists.map((a) => ({
          source: artistId,
          target: a.id,
          collaborations: 1,
        }));

        setNodes((prev) => {
          const existingIds = new Set(prev.map((n) => n.id));
          return [...prev, ...newNodes.filter((n) => !existingIds.has(n.id))];
        });
        setEdges((prev) => {
          const existingKeys = new Set(prev.map((e) => `${e.source}-${e.target}`));
          return [...prev, ...newEdges.filter((e) => !existingKeys.has(`${e.source}-${e.target}`))];
        });
      } catch {
        // expansion failed silently
      } finally {
        setIsExpanding(false);
      }
    },
    [visited, nodes, expand]
  );

  // When origin artist changes, reset graph and seed it
  useEffect(() => {
    if (!graphOriginArtist) return;

    const origin = artistToNode(graphOriginArtist, 0);
    setNodes([origin]);
    setEdges([]);
    setVisited(new Set());
    setSelectedId(graphOriginArtist.id);
    setSelectedArtistInfo(graphOriginArtist);

    const artistMap = new Map<string, SpotifyArtist>();
    artistMap.set(graphOriginArtist.id, graphOriginArtist);

    void expandNode(graphOriginArtist.id, 0, artistMap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graphOriginArtist?.id]);

  function handleNodeClick(node: GraphNode) {
    setSelectedId(node.id);

    // Try to find full artist data we already have
    const knownArtist = graphOriginArtist?.id === node.id ? graphOriginArtist : null;
    if (knownArtist) {
      setSelectedArtistInfo(knownArtist);
      setSelectedArtist(knownArtist);
    }

    // Expand if not visited and depth allows
    if (!visited.has(node.id) && node.depth < MAX_DEPTH) {
      void expandNode(node.id, node.depth, new Map());
    }
  }

  function handleSetAsOrigin() {
    if (!selectedArtistInfo) return;
    setGraphOrigin(selectedArtistInfo);
  }

  function handleNewSearch(artist: SpotifyArtist) {
    setGraphOrigin(artist);
    setSelectedArtist(artist);
  }

  // ─── Empty state ────────────────────────────────────────────────────────────
  if (!graphOriginArtist) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-6 p-8">
        <div className="flex flex-col items-center gap-2 text-center">
          <h2 className="font-display text-3xl tracking-widest text-text-primary">SIX DEGREES</h2>
          <p className="font-sans text-sm text-text-muted max-w-xs">
            Explore artist collaboration networks. Search for an artist to begin.
          </p>
        </div>
        <div className="w-80">
          <ArtistSearch onSelect={handleNewSearch} />
        </div>
        <p className="font-mono text-xs text-text-muted opacity-60">
          Or click &ldquo;Explore Artist&rdquo; from the Now Playing panel
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Top bar */}
      <div className="flex items-center gap-3 border-b border-border bg-bg-surface px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {graphOriginArtist.images[graphOriginArtist.images.length - 1]?.url && (
            <img
              src={graphOriginArtist.images[graphOriginArtist.images.length - 1]!.url}
              alt={graphOriginArtist.name}
              className="h-7 w-7 rounded-full object-cover"
            />
          )}
          <span className="font-sans font-medium text-sm text-text-primary truncate">
            {graphOriginArtist.name}
          </span>
          <span className="font-mono text-xs text-text-muted shrink-0">
            {nodes.length} artists · {edges.length} connections
          </span>
          {isExpanding && (
            <div className="h-3 w-3 animate-spin rounded-full border border-accent-primary border-t-transparent" />
          )}
        </div>

        <div className="ml-auto flex items-center gap-2 shrink-0">
          {/* Depth legend */}
          {(["Origin", "Depth 1", "Depth 2", "Depth 3"] as const).map((label, i) => (
            <div key={i} className="flex items-center gap-1">
              <div
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: ["#e8ff47", "#ff6b35", "#6eb4ff", "#888899"][i] }}
              />
              <span className="font-mono text-xs text-text-muted hidden lg:inline">{label}</span>
            </div>
          ))}
          <div className="w-40 ml-2">
            <ArtistSearch onSelect={handleNewSearch} placeholder="New search..." compact />
          </div>
        </div>
      </div>

      {/* Graph area */}
      <div className="relative flex-1 overflow-hidden">
        <Graph
          nodes={nodes}
          edges={edges}
          selectedId={selectedId}
          visitedIds={visited}
          onNodeClick={handleNodeClick}
        />

        {/* Selected node info card */}
        <AnimatePresence>
          {selectedId && selectedId !== graphOriginArtist.id && (
            <motion.div
              key={selectedId}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2 }}
              className="absolute bottom-4 left-4 max-w-xs rounded-xl border border-border bg-bg-elevated/95 p-3 backdrop-blur-sm"
            >
              {selectedArtistInfo ? (
                <div className="flex items-start gap-3">
                  {selectedArtistInfo.images[selectedArtistInfo.images.length - 1]?.url && (
                    <img
                      src={selectedArtistInfo.images[selectedArtistInfo.images.length - 1]!.url}
                      alt={selectedArtistInfo.name}
                      className="h-12 w-12 rounded-full object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-sans font-semibold text-sm text-text-primary">
                      {selectedArtistInfo.name}
                    </p>
                    {selectedArtistInfo.genres.length > 0 && (
                      <p className="font-mono text-xs text-text-muted truncate">
                        {selectedArtistInfo.genres.slice(0, 3).join(" · ")}
                      </p>
                    )}
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="font-mono text-xs text-text-muted">
                        Popularity {selectedArtistInfo.popularity}
                      </span>
                      <button
                        onClick={handleSetAsOrigin}
                        className="font-mono text-xs text-accent-primary hover:underline"
                      >
                        Set as origin →
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="font-mono text-xs text-text-muted">
                  {nodes.find((n) => n.id === selectedId)?.name ?? selectedId}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Instructions overlay (initial state) */}
        {nodes.length === 1 && !isExpanding && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="font-mono text-xs text-text-muted opacity-40">
              Click a node to expand · Drag to reposition
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
