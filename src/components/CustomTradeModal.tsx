import { ArrowLeftRight, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SEASONS, TEAM_MAP, TEAMS } from '../data/era';
import {
  CustomTrade,
  HistoricalTrade,
  LeagueLedgerState,
  SeasonId,
} from '../types/nba';
import {
  computeLeagueRosters,
  isTeamActiveInSeason,
  resolvePlayer,
} from '../utils/rosterEngine';
import { TeamCrest } from './TeamCrest';
import { usePrefs } from '../i18n/PreferencesContext';

export interface CustomTradeSeed {
  teamAId?: string;
  teamBId?: string;
  teamAOutgoingPlayerIds?: string[];
  teamBOutgoingPlayerIds?: string[];
  teamAPicksIn?: string;
  teamBPicksIn?: string;
  title?: string;
  season?: SeasonId;
  displayDate?: string;
  note?: string;
  basedOnHistoricalTradeId?: string;
}

interface CustomTradeModalProps {
  isOpen: boolean;
  state: LeagueLedgerState;
  seed?: CustomTradeSeed | null;
  onClose: () => void;
  onSubmitCustomTrade: (trade: CustomTrade, markHistoricalId?: string) => void;
}

export function buildSeedFromHistoricalTrade(
  trade: HistoricalTrade
): CustomTradeSeed {
  const teamAId = trade.teamsInvolved[0] ?? 'CHI';
  const teamBId = trade.teamsInvolved[1] ?? 'SAS';
  const legA = trade.legs.find((l) => l.receivingTeamId === teamAId);
  const legB = trade.legs.find((l) => l.receivingTeamId === teamBId);

  return {
    teamAId,
    teamBId,
    // Players received by B came from A; players received by A came from B
    teamAOutgoingPlayerIds: legB?.playersIn ?? [],
    teamBOutgoingPlayerIds: legA?.playersIn ?? [],
    teamAPicksIn: legA?.picksIn.join(', ') ?? '',
    teamBPicksIn: legB?.picksIn.join(', ') ?? '',
    title: `${trade.title} (Custom)`,
    season: trade.season,
    displayDate: trade.displayDate,
    note: trade.nba2kExecutionNote,
    basedOnHistoricalTradeId: trade.id,
  };
}

export function CustomTradeModal({
  isOpen,
  state,
  seed,
  onClose,
  onSubmitCustomTrade,
}: CustomTradeModalProps) {
  const { t, seasonLabel } = usePrefs();
  const [season, setSeason] = useState<SeasonId>(state.activeSeason);
  const [teamAId, setTeamAId] = useState<string>('CHI');
  const [teamBId, setTeamBId] = useState<string>('SAS');
  const [teamAOutgoing, setTeamAOutgoing] = useState<string[]>([]);
  const [teamBOutgoing, setTeamBOutgoing] = useState<string[]>([]);
  const [teamAPicksIn, setTeamAPicksIn] = useState('');
  const [teamBPicksIn, setTeamBPicksIn] = useState('');
  const [title, setTitle] = useState('');
  const [displayDate, setDisplayDate] = useState('Feb 20, 1992');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setSeason(seed?.season ?? state.activeSeason);
    const defaultA = seed?.teamAId ?? 'CHI';
    const defaultB = seed?.teamBId && seed.teamBId !== defaultA ? seed.teamBId : defaultA === 'CHI' ? 'SAS' : 'CHI';
    setTeamAId(defaultA);
    setTeamBId(defaultB);
    setTeamAOutgoing(seed?.teamAOutgoingPlayerIds ?? []);
    setTeamBOutgoing(seed?.teamBOutgoingPlayerIds ?? []);
    setTeamAPicksIn(seed?.teamAPicksIn ?? '');
    setTeamBPicksIn(seed?.teamBPicksIn ?? '');
    setTitle(seed?.title ?? '');
    setDisplayDate(seed?.displayDate ?? t('Mid-Season'));
    setNote(seed?.note ?? '');
  }, [isOpen, seed, state.activeSeason]);

  const liveRosters = useMemo(() => computeLeagueRosters(state, 'live'), [state]);

  const availableTeams = useMemo(
    () =>
      TEAMS.filter((tm) => isTeamActiveInSeason(tm.id, season)).sort((a, b) =>
        a.city.localeCompare(b.city)
      ),
    [season]
  );

  if (!isOpen) return null;

  const rosterA = liveRosters[teamAId]?.activePlayers ?? [];
  const rosterB = liveRosters[teamBId]?.activePlayers ?? [];

  const togglePlayer = (
    playerId: string,
    list: string[],
    setter: (val: string[]) => void
  ) => {
    setErrorMsg('');
    if (list.includes(playerId)) {
      setter(list.filter((id) => id !== playerId));
    } else {
      setter([...list, playerId]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (teamAId === teamBId) {
      setErrorMsg(t('Select two different franchises to execute a trade.'));
      return;
    }

    const picksA = teamAPicksIn
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const picksB = teamBPicksIn
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (
      teamAOutgoing.length === 0 &&
      teamBOutgoing.length === 0 &&
      picksA.length === 0 &&
      picksB.length === 0
    ) {
      setErrorMsg(t('Select at least one player or draft pick to trade.'));
      return;
    }

    const autoTitle =
      title.trim() ||
      `${teamAId} ↔ ${teamBId}: ${[...teamBOutgoing, ...teamAOutgoing]
        .slice(0, 2)
        .map((id) => resolvePlayer(id, state.customPlayers)?.name ?? id)
        .join(' / ') || t('Draft Pick Swap')}`;

    const newTrade: CustomTrade = {
      id: `custom-${Date.now()}`,
      createdAt: new Date().toISOString(),
      displayDate: displayDate.trim() || season,
      season,
      title: autoTitle,
      teamsInvolved: [teamAId, teamBId],
      legs: [
        {
          receivingTeamId: teamAId,
          playersIn: teamBOutgoing,
          picksIn: picksA,
        },
        {
          receivingTeamId: teamBId,
          playersIn: teamAOutgoing,
          picksIn: picksB,
        },
      ],
      note:
        note.trim() ||
        t('Manual commissioner trade executed directly in MyNBA.'),
      basedOnHistoricalTradeId: seed?.basedOnHistoricalTradeId,
    };

    onSubmitCustomTrade(newTrade, seed?.basedOnHistoricalTradeId);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-trade-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-4xl max-h-[94vh] sm:max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="custom-trade-modal-title"
              className="ui-h text-slate-900"
            >
              {t('Manual League Trade Composer')}
            </h2>
            <p className="text-xs text-slate-500">
              {t('Trade players or picks between any two franchises on your live simulated rosters.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close trade composer')}
            className="w-11 h-11 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Top Metadata Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t('Trade Title')}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('e.g., Custom Deadline Swap')}
                className="w-full h-10 px-3 rounded-md border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t('Season')}
              </label>
              <select
                value={season}
                onChange={(e) => setSeason(e.target.value as SeasonId)}
                className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-slate-400"
              >
                {SEASONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {seasonLabel(s.id)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t('In-Game Date Label')}
              </label>
              <input
                type="text"
                value={displayDate}
                onChange={(e) => setDisplayDate(e.target.value)}
                placeholder={t('e.g., Feb 22, 1994')}
                className="w-full h-10 px-3 rounded-md border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
              />
            </div>
          </div>

          {/* Two-Team Asset Selector */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
            {/* Team A Column */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <TeamCrest teamId={teamAId} size="md" />
                <select
                  aria-label={t('Select Franchise A')}
                  value={teamAId}
                  onChange={(e) => {
                    setTeamAId(e.target.value);
                    setTeamAOutgoing([]);
                  }}
                  className="flex-1 h-10 px-3 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-400"
                >
                  {availableTeams.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {tm.city} {tm.name} ({tm.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-xs font-medium text-slate-500">
                {t('Select players {a} sends to {b}:', { a: teamAId, b: teamBId })}
              </div>

              <div className="border border-slate-200 rounded-md max-h-56 overflow-y-auto divide-y divide-slate-100">
                {rosterA.map((entry) => {
                  const checked = teamAOutgoing.includes(entry.player.id);
                  return (
                    <label
                      key={entry.player.id}
                      className={`flex items-center justify-between px-3 py-2 text-sm cursor-pointer transition-colors ${
                        checked ? 'bg-red-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            togglePlayer(entry.player.id, teamAOutgoing, setTeamAOutgoing)
                          }
                          className="rounded border-slate-300 text-red-700 focus:ring-red-700"
                        />
                        <span className="font-medium text-slate-900 truncate">
                          {entry.player.name}
                        </span>
                      </span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0 ml-2">
                        {entry.player.pos}{entry.player.jersey ? ` · #${entry.player.jersey}` : ''}
                      </span>
                    </label>
                  );
                })}
                {rosterA.length === 0 && (
                  <div className="p-4 text-xs text-slate-400 text-center">
                    {t('No active players tracked on {team}.', { team: teamAId })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {t('Draft Picks / Cash Received by {team}', { team: teamAId })}
                </label>
                <input
                  type="text"
                  value={teamAPicksIn}
                  onChange={(e) => setTeamAPicksIn(e.target.value)}
                  placeholder={t('e.g., 1995 1st Rd Pick (comma-separated)')}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>

            {/* Team B Column */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <TeamCrest teamId={teamBId} size="md" />
                <select
                  aria-label={t('Select Franchise B')}
                  value={teamBId}
                  onChange={(e) => {
                    setTeamBId(e.target.value);
                    setTeamBOutgoing([]);
                  }}
                  className="flex-1 h-10 px-3 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-400"
                >
                  {availableTeams.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {tm.city} {tm.name} ({tm.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-xs font-medium text-slate-500">
                {t('Select players {a} sends to {b}:', { a: teamBId, b: teamAId })}
              </div>

              <div className="border border-slate-200 rounded-md max-h-56 overflow-y-auto divide-y divide-slate-100">
                {rosterB.map((entry) => {
                  const checked = teamBOutgoing.includes(entry.player.id);
                  return (
                    <label
                      key={entry.player.id}
                      className={`flex items-center justify-between px-3 py-2 text-sm cursor-pointer transition-colors ${
                        checked ? 'bg-red-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            togglePlayer(entry.player.id, teamBOutgoing, setTeamBOutgoing)
                          }
                          className="rounded border-slate-300 text-red-700 focus:ring-red-700"
                        />
                        <span className="font-medium text-slate-900 truncate">
                          {entry.player.name}
                        </span>
                      </span>
                      <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0 ml-2">
                        {entry.player.pos}{entry.player.jersey ? ` · #${entry.player.jersey}` : ''}
                      </span>
                    </label>
                  );
                })}
                {rosterB.length === 0 && (
                  <div className="p-4 text-xs text-slate-400 text-center">
                    {t('No active players tracked on {team}.', { team: teamBId })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {t('Draft Picks / Cash Received by {team}', { team: teamBId })}
                </label>
                <input
                  type="text"
                  value={teamBPicksIn}
                  onChange={(e) => setTeamBPicksIn(e.target.value)}
                  placeholder={t('e.g., 1996 2nd Rd Pick (comma-separated)')}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>
          </div>

          {/* Summary Preview */}
          <div className="p-4 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-slate-900">
                {t('{team} receives:', { team: TEAM_MAP[teamAId]?.id ?? teamAId })}
              </span>{' '}
              {teamBOutgoing.length > 0
                ? teamBOutgoing
                    .map((id) => resolvePlayer(id, state.customPlayers)?.name ?? id)
                    .join(', ')
                : t('No players')}
              {teamAPicksIn.trim() ? ` + ${teamAPicksIn.trim()}` : ''}
            </div>
            <ArrowLeftRight className="w-4 h-4 text-slate-400 hidden sm:block shrink-0" />
            <div>
              <span className="font-semibold text-slate-900">
                {t('{team} receives:', { team: TEAM_MAP[teamBId]?.id ?? teamBId })}
              </span>{' '}
              {teamAOutgoing.length > 0
                ? teamAOutgoing
                    .map((id) => resolvePlayer(id, state.customPlayers)?.name ?? id)
                    .join(', ')
                : t('No players')}
              {teamBPicksIn.trim() ? ` + ${teamBPicksIn.trim()}` : ''}
            </div>
          </div>

          {/* Commissioner Note */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t('Commissioner Note (Optional)')}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('e.g., Adjusted pick protection for MyNBA salary cap matching')}
              className="w-full h-10 px-3 rounded-md border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
            />
          </div>

          {errorMsg && (
            <div className="text-xs font-medium text-red-700">{errorMsg}</div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-10 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              {t('Cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 min-h-11 sm:min-h-10 ui-go text-xs font-bold cursor-pointer"
            >
              {t('Execute Custom Trade')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
