import { Crown, Medal, Star, Trophy } from 'lucide-react';
import { ReactNode } from 'react';
import { ERA, TEAM_MAP } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { SeasonId } from '../types/nba';
import { SeasonOutcome, titleStreak, Totals, totalsOf } from '../utils/seasonHistory';
import { teamAlignment } from '../utils/rosterEngine';
import { useTableTeam } from './RealLeague';
import { RosterBox, RosterHead, RosterPlayer } from './RosterArt';
import type { SeasonRow } from './SeasonsView';

/** Part of Home → History: everything your franchise has added up in the seasons you closed, next to what the real team did in the same ones. */
export function FranchiseTotals({ season, rows }: { /** The one you are playing */ season: SeasonId; rows: SeasonRow[] }) {
  const { t, seasonShort } = usePrefs();
  const { teamId } = useMyTeam();
  const tableTeam = useTableTeam(season);
  const closed = rows.filter((r) => r.closed && r.closed.team === teamId);
  const others = rows.filter((r) => r.closed && r.closed.team !== teamId).length;

  if (!teamId) return null;
  const otherNote = others > 0 && <p className="mt-1 px-1 text-[12.5px] leading-snug text-slate-500">{others === 1 ? t('1 season closed with another team is not added here.') : t('{n} seasons closed with other teams are not added here.', { n: others })}</p>;
  if (!closed.length) return otherNote || null;

  const me = totalsOf(closed.map((r) => ({ season: r.season, team: teamId, o: r.closed as SeasonOutcome })));
  // Real life only counts the same seasons, and only once they are over.
  const realRows = closed.filter((r) => r.real?.w !== undefined && r.real.result);
  const real = realRows.length === closed.length ? totalsOf(realRows.map((r) => ({ season: r.season, team: teamId, o: r.real! }))) : null;

  const pct = (x: Totals) => (x.w + x.l ? `${Math.round((x.w / (x.w + x.l)) * 100)} %` : '—');
  const trades = closed.reduce((n, r) => n + r.closed!.moves.trades.length, 0);
  const signings = closed.reduce((n, r) => n + r.closed!.moves.signings, 0);
  const sums: [string, string, string?][] = [
    [t('Record'), `${me.w}-${me.l}`, real ? `${real.w}-${real.l}` : undefined],
    [t('Wins %'), pct(me), real ? pct(real) : undefined],
    [t('In the playoffs'), t('{a} of {b}', { a: me.playoffs, b: me.seasons }), real ? t('{a} of {b}', { a: real.playoffs, b: real.seasons }) : undefined],
    ...(me.po.w + me.po.l > 0 ? ([[t('Playoff record'), `${me.po.w}-${me.po.l}`, real ? `${real.po.w}-${real.po.l}` : undefined]] as [string, string, string?][]) : []),
    [t('Own trades'), String(trades), real ? '—' : undefined],
    [t('Own signings'), String(signings), real ? '—' : undefined],
  ];

  const list = (seasons: SeasonId[]) => (seasons.length > 3 ? `${seasons.slice(-3).map(seasonShort).join(', ')}…` : seasons.map(seasonShort).join(', '));
  const winners = (won: Totals['mvp']) => {
    const by = new Map<string, SeasonId[]>();
    for (const x of won) by.set(x.name, [...(by.get(x.name) ?? []), x.season]);
    return [...by].map(([name, s]) => (s.length > 1 ? `${name} (${s.length})` : `${name}, ${seasonShort(s[0])}`)).join('; ');
  };
  const east = TEAM_MAP[teamId] && teamAlignment(TEAM_MAP[teamId], season).conference === 'East';
  const trophies: { icon: ReactNode; title: string; detail: string; n: number; real?: number }[] = [
    { icon: <Crown className="h-5 w-5" />, title: t('Championships'), detail: list(me.rings), n: me.rings.length, real: real?.rings.length },
    { icon: <Trophy className="h-5 w-5" />, title: t(east ? 'East titles' : 'West titles'), detail: list(me.conference), n: me.conference.length, real: real?.conference.length },
    { icon: <Star className="h-5 w-5" />, title: 'MVP', detail: winners(me.mvp), n: me.mvp.length, real: real?.mvp.length },
    { icon: <Medal className="h-5 w-5" />, title: t('Finals MVP'), detail: winners(me.fmvp), n: me.fmvp.length, real: real?.fmvp.length },
  ];

  const ranked = [...closed].filter((r) => r.closed!.w !== undefined).sort((a, b) => b.closed!.w! / (b.closed!.w! + b.closed!.l!) - a.closed!.w! / (a.closed!.w! + a.closed!.l!));
  const best = ranked[0];
  const streak = titleStreak(me.rings);
  const marks: [string, string, string?][] = [
    ...(best ? ([[`${t('Best record')} (${seasonShort(best.season)})`, `${best.closed!.w}-${best.closed!.l}`]] as [string, string][]) : []),
    ...(streak > 1 ? ([[t('Titles in a row'), String(streak)]] as [string, string][]) : []),
  ];
  const team = tableTeam(teamId);

  return (
    <div className="space-y-3">
      <RosterHead title={t('Your franchise')} note={me.seasons === 1 ? t('1 season closed') : t('{n} seasons closed', { n: me.seasons })} />
      <RosterBox>
        <table className="rt-sums">
          <thead>
            <tr>
              <th>{t('Totals')}</th>
              <th>{t('Your save')}</th>
              {real && <th>{t('Real NBA')}</th>}
            </tr>
          </thead>
          <tbody>
            {[...sums, ...marks].map(([label, a, b]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{a}</td>
                {real && <td>{b}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </RosterBox>

      <RosterHead title={t('Trophies and awards')} note={real ? `${t('You')} | ${t('Real')}` : undefined} />
      <RosterBox>
        <ul>
          {trophies.map((x) => (
            <RosterPlayer key={x.title} team={team} num={x.icon} name={x.title} sub={x.detail} dim={!x.n && !x.real}>
              <span className="rt-pair">
                <span>{x.n}</span>
                {real && <span>{x.real}</span>}
              </span>
            </RosterPlayer>
          ))}
        </ul>
      </RosterBox>
      {otherNote}
      {!real && ERA.id !== 'modern' && <p className="mt-1 px-1 text-[12.5px] leading-snug text-slate-500">{t('The comparison with real life appears when every closed season has real data for this team.')}</p>}
    </div>
  );
}
