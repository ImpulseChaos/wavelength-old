import prisma from "../lib/prisma";
import { getArtist, getRelatedArtists, getBatchArtists } from "./spotify";
import type { SpotifyArtist } from "../types/spotify";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export interface GraphPayload {
  artist: SpotifyArtist;
  relatedArtists: SpotifyArtist[];
}

export async function getOrFetchRelatedArtists(
  userId: string,
  artistId: string
): Promise<GraphPayload> {
  // Fetch origin artist info in parallel with DB cache lookup
  const [artist, cachedEdges] = await Promise.all([
    getArtist(userId, artistId),
    prisma.graphEdgeCache.findMany({ where: { artistId } }),
  ]);

  const freshEdges = cachedEdges.filter(
    (e: { fetchedAt: Date }) => Date.now() - e.fetchedAt.getTime() < SEVEN_DAYS_MS
  );

  // Use cache if we have enough fresh edges
  if (freshEdges.length >= 5) {
    const relatedIds = freshEdges.map((e: { relatedArtistId: string }) => e.relatedArtistId);
    const relatedArtists = await getBatchArtists(userId, relatedIds);
    return { artist, relatedArtists };
  }

  // Fetch fresh from Spotify
  const relatedArtists = await getRelatedArtists(userId, artistId);

  // Upsert edges — non-fatal failures
  await Promise.allSettled(
    relatedArtists.map((rel) =>
      prisma.graphEdgeCache.upsert({
        where: { artistId_relatedArtistId: { artistId, relatedArtistId: rel.id } },
        create: { artistId, relatedArtistId: rel.id, collaborations: 1 },
        update: { fetchedAt: new Date() },
      })
    )
  );

  return { artist, relatedArtists };
}
