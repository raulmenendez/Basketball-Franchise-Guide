import { PenLine, UserX } from 'lucide-react';
import { useMemo, useState, type CSSProperties } from 'react';
import { ERA, TEAM_MAP, TEAMS } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import { FreeAgentEntry, LeagueLedgerState, Player } from '../types/nba';
import { profileOf, useGameDayData, useGameDaySaved } from '../utils/gameDay';
import { computeFreeAgentPool, isTeamActiveInSeason } from '../utils/rosterEngine';
import { longestWord, RosterBox, RosterChips, RosterHero, RosterRow } from './RosterArt';
import { inkOn, isHex } from './SeasonMonth';

interface FreeAgentPoolProps {
  state: LeagueLedgerState;
  onSignFreeAgent: (playerId: string, teamId: string) => void;
}

/** Sign him for your team with one tap, or for the one you choose. */
function SignFor({ player, teams, onSign }: { player: Player; teams: { id: string; label: string }[]; onSign: (teamId: string) => void }) {
  const { t } = usePrefs();
  const { teamId: myTeam } = useMyTeam();
  const { getLook } = useTeamLook();
  const [other, setOther] = useState('');
  const mine = teams.some((tm) => tm.id === myTeam) ? myTeam ?? '' : '';
  const target = other || mine;
  const look = target ? getLook(target) : undefined;
  const style = look && isHex(look.primary) ? ({ '--rt-act': look.primary, '--rt-act-on': inkOn(look.primary) } as CSSProperties) : undefined;
  return (
    <div className="rt-sign" style={style}>
      <button type="button" disabled={!target} onClick={() => onSign(target)}>
        <PenLine className="w-3.5 h-3.5 shrink-0" />
        {look ? t('Sign for {team}', { team: look.name }) : t('Sign')}
      </button>
      <select aria-label={t('Team to sign {player}', { player: player.name })} value={other} onChange={(e) => setOther(e.target.value)}>
        <option value="">{mine ? t('Another team…') : t('Choose team…')}</option>
        {teams
          .filter((tm) => tm.id !== mine)
          .map((tm) => (
            <option key={tm.id} value={tm.id}>
              {tm.label}
            </option>
          ))}
      </select>
    </div>
  );
}

const POSITIONS = ['PG', 'SG', 'SF', 'PF', 'C'];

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

  const gameData = useGameDayData(ERA.id, state.activeSeason);
  const { saved } = useGameDaySaved(ERA.id, '');
  /** Same OVR as in the preview of a game; none for a player with no numbers to estimate it from. */
  const ovrOf = (player: Player) => {
    const data = gameData;
    if (!data) return undefined;
    const p = profileOf(player, data, saved.ovr);
    return p.noData && !p.ovrFromUser && p.ovr === 60 ? undefined : p.ovr;
  };
  const [pos, setPos] = useState('');
  const [open, setOpen] = useState('');
  const ofPos = (p: string) => pool.filter((e) => e.player.pos === p);
  // Signing the last one of a position goes back to everybody
  const shownPos = pos && ofPos(pos).length ? pos : '';
  const ranked = (shownPos ? ofPos(shownPos) : pool)
    .map((entry) => ({ entry, ovr: ovrOf(entry.player) }))
    .sort((a, b) => (b.ovr ?? 0) - (a.ovr ?? 0));
  const best = ranked[0]?.ovr !== undefined ? ranked[0] : undefined;
  const others = best ? ranked.slice(1) : ranked;

  // Nobody's player: no team colours
  const slab = ({ player }: FreeAgentEntry) => ({ id: player.id, abbr: player.pos, name: player.name, color: '#3f4654', color2: '#8a93a5' });
  const about = (entry: FreeAgentEntry) => {
    const prev = entry.previousTeamId ? TEAM_MAP[entry.previousTeamId] : undefined;
    const why =
      entry.reason === 'released' && prev
        ? t('Released by {team} · {date}', { team: `${prev.city} ${prev.name}`, date: entry.since ?? '' })
        : entry.player.roleNote
          ? t(entry.player.roleNote)
          : t('Unsigned free agent');
    return [entry.player.jersey && `#${entry.player.jersey}`, why].filter(Boolean).join(' · ');
  };
  const signFor = ({ player }: FreeAgentEntry) => <SignFor key={player.id} player={player} teams={teams} onSign={(teamId) => onSignFreeAgent(player.id, teamId)} />;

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
      {pool.length > 0 ? (
        <>
          <RosterChips
            items={[{ id: '', label: t('All'), n: pool.length }, ...POSITIONS.map((p) => ({ id: p, label: p, n: ofPos(p).length }))]}
            value={shownPos}
            onPick={setPos}
          />
          {best && (
            <RosterHero
              team={slab(best.entry)}
              big={best.ovr}
              kicker={`${t('Best available')} · ${best.entry.player.pos}`}
              name={best.entry.player.name}
              longest={longestWord(best.entry.player.name)}
              line={about(best.entry)}
            >
              {signFor(best.entry)}
            </RosterHero>
          )}
          {others.length > 0 && (
            <RosterBox>
              {others.map(({ entry, ovr }) => (
                <RosterRow
                  key={entry.player.id}
                  team={slab(entry)}
                  line={about(entry)}
                  openLine={about(entry)}
                  value={ovr}
                  open={open === entry.player.id}
                  onToggle={() => setOpen(open === entry.player.id ? '' : entry.player.id)}
                >
                  {signFor(entry)}
                </RosterRow>
              ))}
            </RosterBox>
          )}
        </>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-slate-100 text-slate-500 mb-3">
            <UserX className="w-5 h-5" />
          </span>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {t('The pool is empty. Release a player from Team Detail (Live Simulated) to make him a free agent.')}
          </p>
        </div>
      )}
    </div>
  );
}
