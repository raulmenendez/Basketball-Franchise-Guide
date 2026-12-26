import { PenLine, UserX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TEAM_MAP, TEAMS } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { FreeAgentEntry, LeagueLedgerState } from '../types/nba';
import { computeFreeAgentPool, isTeamActiveInSeason } from '../utils/rosterEngine';

interface FreeAgentPoolProps {
  state: LeagueLedgerState;
  onSignFreeAgent: (playerId: string, teamId: string) => void;
}

function FreeAgentRow({
  entry,
  teams,
  onSign,
}: {
  entry: FreeAgentEntry;
  teams: { id: string; label: string }[];
  onSign: (teamId: string) => void;
}) {
  const { t } = usePrefs();
  const [teamId, setTeamId] = useState('');
  const prev = entry.previousTeamId ? TEAM_MAP[entry.previousTeamId] : undefined;

  return (
    <li className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="font-medium text-slate-900">{entry.player.name}</span>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {entry.player.pos}{entry.player.jersey ? ` · #${entry.player.jersey}` : ''}
          </span>
        </div>
        <div className="text-xs text-slate-500 mt-0.5">
          {entry.reason === 'released' && prev
            ? t('Released by {team} · {date}', { team: `${prev.city} ${prev.name}`, date: entry.since ?? '' })
            : entry.player.roleNote
              ? t(entry.player.roleNote)
              : t('Unsigned free agent')}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <select
          aria-label={t('Team to sign {player}', { player: entry.player.name })}
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
          className="flex-1 min-w-0 sm:flex-none sm:w-56 h-10 px-3 rounded-md border border-slate-200 bg-white text-sm text-slate-900"
        >
          <option value="">{t('Choose team…')}</option>
          {teams.map((tm) => (
            <option key={tm.id} value={tm.id}>
              {tm.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!teamId}
          onClick={() => {
            onSign(teamId);
            setTeamId('');
          }}
          className="shrink-0 inline-flex items-center gap-1.5 h-10 px-3.5 rounded-md bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
        >
          <PenLine className="w-3.5 h-3.5" />
          {t('Sign')}
        </button>
      </div>
    </li>
  );
}

/** League-wide pool of players without a team in the live league. */
export function FreeAgentPool({ state, onSignFreeAgent }: FreeAgentPoolProps) {
  const { t, seasonLabel } = usePrefs();
  const pool = useMemo(() => computeFreeAgentPool(state), [state]);
  const teams = useMemo(
    () =>
      TEAMS.filter((tm) => isTeamActiveInSeason(tm.id, state.activeSeason))
        .sort((a, b) => a.city.localeCompare(b.city))
        .map((tm) => ({ id: tm.id, label: `${tm.city} ${tm.name} (${tm.id})` })),
    [state.activeSeason]
  );

  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs font-medium text-slate-500 mb-1">
          {t('{season} · Live Simulated League', { season: seasonLabel(state.activeSeason) })}
        </div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
          {t('Free-Agent Pool')}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
          {t('Players without a team in your live league: released players and free agents who have not signed yet. Release players from Team Detail to add them here, or sign them to any team.')}
        </p>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {pool.length > 0 ? (
          <ul className="px-4 sm:px-6 divide-y divide-slate-100">
            {pool.map((entry) => (
              <FreeAgentRow
                key={entry.player.id}
                entry={entry}
                teams={teams}
                onSign={(teamId) => onSignFreeAgent(entry.player.id, teamId)}
              />
            ))}
          </ul>
        ) : (
          <div className="p-10 text-center">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-slate-100 text-slate-500 mb-3">
              <UserX className="w-5 h-5" />
            </span>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {t('The pool is empty. Release a player from Team Detail (Live Simulated) to make him a free agent.')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
