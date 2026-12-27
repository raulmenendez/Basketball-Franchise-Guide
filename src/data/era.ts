import { HistoricalRetirement, HistoricalSigning, HistoricalTrade, Player, SeasonId, Team } from '../types/nba';
import { SeasonSliderProfile } from './gameplaySliders';
import { ERA_DATASETS, EraId, EraMeta, SeasonMeta } from './eras';
import { syncModernSeasons } from './modern/futureSeasons';

/**
 * Active-era data. These are ES module live bindings: `setActiveEra` swaps them,
 * and the app remounts (keyed by era) so every component reads the new era.
 * Components import from here instead of the per-era data files.
 */
export let ERA: EraMeta = ERA_DATASETS.jordan.meta;
export let SEASONS: SeasonMeta[] = ERA_DATASETS.jordan.seasons;
export let TEAMS: Team[] = ERA_DATASETS.jordan.teams;
export let TEAM_MAP: Record<string, Team> = ERA_DATASETS.jordan.teamMap;
export let PLAYERS_DATABASE: Player[] = ERA_DATASETS.jordan.players;
export let PLAYER_MAP: Record<string, Player> = ERA_DATASETS.jordan.playerMap;
export let HISTORICAL_TRADES: HistoricalTrade[] = ERA_DATASETS.jordan.trades;
export let HISTORICAL_RETIREMENTS: HistoricalRetirement[] = ERA_DATASETS.jordan.retirements;
export let HISTORICAL_SIGNINGS: HistoricalSigning[] = ERA_DATASETS.jordan.signings;
export let SEASON_SLIDER_PROFILES: SeasonSliderProfile[] = ERA_DATASETS.jordan.sliders;

/** Pseudo team id for the free-agent pool. */
export const FREE_AGENT_ID = 'FA';

/** The Current Season itself: its name says it all, so no year is shown beside it (the seasons after it do show theirs). */
export const isCurrentSeason = (season: SeasonId) => ERA.id === 'modern' && season === ERA.startSeason;

/** Whether there is a real league to look at that season: the Current Season has none in the seasons after it. */
export const hasRealLeague = (season: SeasonId) => ERA.id !== 'modern' || season === ERA.startSeason;

export function setActiveEra(id: EraId) {
  if (id === 'modern') syncModernSeasons();
  const d = ERA_DATASETS[id] ?? ERA_DATASETS.jordan;
  ERA = d.meta;
  SEASONS = d.seasons;
  TEAMS = d.teams;
  TEAM_MAP = d.teamMap;
  PLAYERS_DATABASE = d.players;
  PLAYER_MAP = d.playerMap;
  HISTORICAL_TRADES = d.trades;
  HISTORICAL_RETIREMENTS = d.retirements;
  HISTORICAL_SIGNINGS = d.signings;
  SEASON_SLIDER_PROFILES = d.sliders;
}
