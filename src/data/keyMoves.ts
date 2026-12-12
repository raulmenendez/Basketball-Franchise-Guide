import { ERA } from './era';
import { KEY_MOVE_IDS } from './keyMoves.generated';

/**
 * Key moves: historical trades, signings and retirements that touch a starter or a rotation
 * player (the real top 9 the reality % compares against). The rest are depth moves, hidden
 * unless the user turns on "See all moves". Regenerate with `npx tsx scripts/build-key-moves.ts`.
 */
const KEY_SETS: Record<string, Set<string>> = Object.fromEntries(
  Object.entries(KEY_MOVE_IDS).map(([era, ids]) => [era, new Set(ids)])
);

export function isKeyMove(id: string): boolean {
  const set = KEY_SETS[ERA.id];
  return set ? set.has(id) : true;
}

/** Whether a historical move is listed and counted with the current "See all moves" choice. */
export function isMoveShown(id: string, showAllMoves: boolean): boolean {
  return showAllMoves || isKeyMove(id);
}
