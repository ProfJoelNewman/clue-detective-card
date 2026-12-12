import type { Card, EditionType, Player, TokenColorOption } from '../types/clue';

export const TOKEN_COLORS: TokenColorOption[] = [
  { id: 'scarlett', label: 'Scarlett Crimson', hex: '#DC2626' },
  { id: 'mustard', label: 'Mustard Gold', hex: '#D97706' },
  { id: 'white', label: 'Ivory Pearl', hex: '#E5E7EB' },
  { id: 'orchid', label: 'Orchid Rose', hex: '#DB2777' },
  { id: 'green', label: ' Tudor Emerald', hex: '#059669' },
  { id: 'peacock', label: 'Peacock Sapphire', hex: '#2563EB' },
  { id: 'plum', label: 'Plum Amethyst', hex: '#9333EA' },
  { id: 'brass', label: 'Antique Brass', hex: '#D4AF37' },
];

export function buildDeckForEdition(edition: EditionType, previousCards?: Card[]): Card[] {
  if (edition === 'custom' && previousCards && previousCards.length === 21) {
    return previousCards.map((c) => ({ ...c }));
  }

  const thirdSuspect = edition === 'modern' ? 'Dr. Orchid' : 'Mrs. White';

  return [
    // Suspects (6)
    { id: 's1', category: 'suspect', name: 'Miss Scarlett' },
    { id: 's2', category: 'suspect', name: 'Colonel Mustard' },
    { id: 's3', category: 'suspect', name: thirdSuspect },
    { id: 's4', category: 'suspect', name: 'Mr. Green' },
    { id: 's5', category: 'suspect', name: 'Mrs. Peacock' },
    { id: 's6', category: 'suspect', name: 'Professor Plum' },

    // Weapons (6)
    { id: 'w1', category: 'weapon', name: 'Candlestick' },
    { id: 'w2', category: 'weapon', name: 'Dagger' },
    { id: 'w3', category: 'weapon', name: 'Lead Pipe' },
    { id: 'w4', category: 'weapon', name: 'Revolver' },
    { id: 'w5', category: 'weapon', name: 'Rope' },
    { id: 'w6', category: 'weapon', name: 'Wrench' },

    // Rooms (9)
    { id: 'r1', category: 'room', name: 'Kitchen' },
    { id: 'r2', category: 'room', name: 'Ballroom' },
    { id: 'r3', category: 'room', name: 'Conservatory' },
    { id: 'r4', category: 'room', name: 'Dining Room' },
    { id: 'r5', category: 'room', name: 'Billiard Room' },
    { id: 'r6', category: 'room', name: 'Library' },
    { id: 'r7', category: 'room', name: 'Lounge' },
    { id: 'r8', category: 'room', name: 'Hall' },
    { id: 'r9', category: 'room', name: 'Study' },
  ];
}

export function computeInitials(name: string, fallback = 'P'): string {
  const trimmed = name.trim();
  if (!trimmed) return fallback;
  if (trimmed.toLowerCase() === 'me') return 'ME';
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

export function createDefaultPlayers(): Player[] {
  return [
    {
      id: 'me',
      name: 'Me',
      initials: 'ME',
      isMe: true,
      color: '#D4AF37',
    },
    {
      id: 'p2',
      name: 'Player 2',
      initials: 'P2',
      isMe: false,
      color: '#DC2626',
    },
    {
      id: 'p3',
      name: 'Player 3',
      initials: 'P3',
      isMe: false,
      color: '#2563EB',
    },
    {
      id: 'p4',
      name: 'Player 4',
      initials: 'P4',
      isMe: false,
      color: '#059669',
    },
  ];
}

/**
 * Returns players ordered for the Detective Grid columns:
 * "Me" is always first (leftmost column next to sticky card names),
 * followed by all other players in clockwise seating order starting from Me's left.
 */
export function getGridOrderedPlayers(players: Player[]): Player[] {
  const meIndex = players.findIndex((p) => p.isMe);
  if (meIndex <= 0) return players;
  return [
    players[meIndex],
    ...players.slice(meIndex + 1),
    ...players.slice(0, meIndex),
  ];
}

/**
 * Returns the other players in clockwise response order starting immediately after `suggesterId`.
 */
export function getClockwiseResponders(players: Player[], suggesterId: string): Player[] {
  const idx = players.findIndex((p) => p.id === suggesterId);
  if (idx === -1) return players.filter((p) => p.id !== suggesterId);
  const ordered: Player[] = [];
  for (let offset = 1; offset < players.length; offset++) {
    ordered.push(players[(idx + offset) % players.length]);
  }
  return ordered;
}

/**
 * Standard 21-card Clue deal distribution (18 cards dealt after 3 placed in Confidential Envelope).
 */
export function getStandardDealCounts(playerCount: number): number[] {
  if (playerCount < 2) return [18];
  const totalDealt = 18;
  const base = Math.floor(totalDealt / playerCount);
  const remainder = totalDealt % playerCount;
  return Array.from({ length: playerCount }, (_, idx) => (idx < remainder ? base + 1 : base));
}
