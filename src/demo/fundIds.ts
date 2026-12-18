// The three demo funds, in ONE place. Every screen, colour and JSON file uses these
// ids. A later milestone maps the money engine's own fund ids to them here, and
// nowhere else.
//
// The demo disguises the real indexes: the names and ids below are all a student
// ever sees.

export const FUND_IDS = ['big', 'tech', 'canada'] as const;
export type FundId = (typeof FUND_IDS)[number];

export const FUNDS: Record<FundId, { name: string; label: string; colour: string }> = {
  big: { name: 'Big Companies', label: 'Big Companies Fund', colour: '#146DE4' },
  tech: { name: 'Tech', label: 'Tech Fund', colour: '#F06008' },
  canada: { name: 'Canada', label: 'Canada Fund', colour: '#074945' },
};

/**
 * The money engine's fund ids → the demo's. Milestone 2 reads engine output through
 * this map, so the engine's own names never reach a public file.
 */
export const ENGINE_FUND_IDS: Record<string, FundId> = {
  dow: 'big',
  nasdaq100: 'tech',
  tsx: 'canada',
};

export const isFundId = (id: string | null | undefined): id is FundId =>
  !!id && (FUND_IDS as readonly string[]).includes(id);
