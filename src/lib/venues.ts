export type LatLng = [number, number]

export const CAMPUS_CENTER: LatLng = [36.9916, -122.0609]

type Venue = { name: string; aliases?: string[]; coords: LatLng }

// Coordinates are approximate placeholders: verify each by right-clicking
// the spot in Google Maps and copying the lat/lng.
export const VENUES: Venue[] = [
  { name: 'Stevenson Event Center', aliases: ['stevenson event ctr'], coords: [36.9962, -122.0524] },
  { name: 'Cowell College', aliases: ['cowell'], coords: [36.9976, -122.0540] },
  { name: 'Stevenson College', aliases: ['stevenson'], coords: [36.9962, -122.0524] },
  { name: 'Crown College', aliases: ['crown'], coords: [37.0003, -122.0545] },
  { name: 'Merrill College', aliases: ['merrill'], coords: [36.9999, -122.0527] },
  { name: 'Porter College', aliases: ['porter'], coords: [36.9941, -122.0654] },
  { name: 'Kresge College', aliases: ['kresge'], coords: [36.9980, -122.0662] },
  { name: 'Oakes College', aliases: ['oakes'], coords: [36.9887, -122.0653] },
  { name: 'Rachel Carson College', aliases: ['rachel carson'], coords: [36.9915, -122.0656] },
  { name: 'College Nine', aliases: ['college 9'], coords: [37.0000, -122.0585] },
  { name: 'John R. Lewis College', aliases: ['john r. lewis', 'jrl'], coords: [37.0005, -122.0585] },
  { name: 'McHenry Library', aliases: ['mchenry'], coords: [36.9962, -122.0584] },
]

export const VENUE_NAMES = VENUES.map((v) => v.name)

export function findVenue(location: string): LatLng | null {
  const text = location.trim().toLowerCase()
  if (!text) return null

  // Build every searchable term, longest first so specific names win
  const terms = VENUES.flatMap((v) =>
    [v.name, ...(v.aliases ?? [])].map((t) => ({ term: t.toLowerCase(), coords: v.coords }))
  ).sort((a, b) => b.term.length - a.term.length)

  return terms.find((t) => text.includes(t.term))?.coords ?? null
}
