import { Award, Crown, Medal, Star, Trophy } from 'lucide-react';
import { ReactNode } from 'react';
import { ERA, TEAM_MAP } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { LeagueLedgerState, SeasonId } from '../types/nba';
import { SeasonOutcome, titleStreak, Totals, totalsOf } from '../utils/seasonHistory';
import { teamAlignment } from '../utils/rosterEngine';
import { useOutcomeText, useSeasonRows } from './SeasonsView';

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
    <h2 className="px-3.5 pb-1.5 pt-2.5 font-condensed text-xl font-bold leading-none text-slate-900">{title}</h2>
    {children}
  </section>
);

/** Everything your franchise has added up in the seasons you closed, next to what the real team did in the same ones. */
export function FranchiseView({ state, onOpenSeasons }: { state: LeagueLedgerState; onOpenSeasons: () => void }) {
  const { t, seasonShort } = usePrefs();
  const { teamId, openPicker } = useMyTeam();
  const text = useOutcomeText();
  const rows = useSeasonRows(state);
  const closed = rows.filter((r) => r.closed && r.closed.team === teamId);
  const others = rows.filter((r) => r.closed && r.closed.team !== teamId).length;

  const button = 'mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-brand-orange px-4 text-[14.5px] font-bold text-[#fff]';
  const head = (sub: string) => (
    <header className="mb-4">
      <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Trophy className="h-3.5 w-3.5" />
        {t(ERA.name)}
      </div>
      <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
        {teamId ? t('Your franchise: {team}', { team: text.name(teamId, state.activeSeason) }) : t('Your franchise')}
      </h1>
      <p className="mt-1 text-sm leading-snug text-slate-600">{sub}</p>
    </header>
  );

  if (!teamId)
    return (
      <>
        {head(t('Pick the team you play with to add up its seasons.'))}
        <button type="button" onClick={openPicker} className={button.replace('mt-3 ', '')}>
          {t('Choose your team')}
        </button>
      </>
    );
  const otherNote = others > 0 && <p className="mt-1 px-1 text-[12.5px] leading-snug text-slate-500">{others === 1 ? t('1 season closed with another team is not added here.') : t('{n} seasons closed with other teams are not added here.', { n: others })}</p>;
  if (!closed.length)
    return (
      <>
        {head(t('Your record, trophies and awards add up here as you close seasons.'))}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-[13.5px] leading-snug text-slate-700">
          {t('You have not closed any season yet. When you finish one, press «Close season» in Seasons.')}
          <button type="button" onClick={onOpenSeasons} className={button}>
            {t('Go to Seasons')}
          </button>
        </div>
        {otherNote}
      </>
    );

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
  const east = TEAM_MAP[teamId] && teamAlignment(TEAM_MAP[teamId], state.activeSeason).conference === 'East';
  const trophies: { icon: ReactNode; title: string; detail: string; n: number; real?: number }[] = [
    { icon: <Crown className="h-5 w-5" />, title: t('Championships'), detail: list(me.rings), n: me.rings.length, real: real?.rings.length },
    { icon: <Trophy className="h-5 w-5" />, title: t(east ? 'East titles' : 'West titles'), detail: list(me.conference), n: me.conference.length, real: real?.conference.length },
    { icon: <Star className="h-5 w-5" />, title: 'MVP', detail: winners(me.mvp), n: me.mvp.length, real: real?.mvp.length },
    { icon: <Medal className="h-5 w-5" />, title: t('Finals MVP'), detail: winners(me.fmvp), n: me.fmvp.length, real: real?.fmvp.length },
  ];

  const ranked = [...closed].filter((r) => r.closed!.w !== undefined).sort((a, b) => b.closed!.w! / (b.closed!.w! + b.closed!.l!) - a.closed!.w! / (a.closed!.w! + a.closed!.l!));
  const best = ranked[0];
  const streak = titleStreak(me.rings);
  const span = closed.length === 1 ? seasonShort(closed[0].season) : t('{a} to {b}', { a: seasonShort(closed[0].season), b: seasonShort(closed[closed.length - 1].season) });

  return (
    <div>
      {head(closed.length === 1 ? t('The season you have closed: {span}.', { span }) : t('The {n} seasons you have closed: {span}.', { n: closed.length, span }))}

      <Card title={t('Totals')}>
        <table className="w-full border-collapse text-[13.5px]">
          <thead>
            <tr className="text-left text-xs text-slate-500">
              <th className="w-[38%] px-3.5 py-1.5" />
              <th className="px-2 py-1.5 font-semibold">{t('Your save')}</th>
              {real && <th className="px-2 py-1.5 font-semibold">{t('Real NBA')}</th>}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {sums.map(([label, a, b]) => (
              <tr key={label} className="border-t border-slate-200">
                <th className="px-3.5 py-2 text-left text-[12.5px] font-normal leading-snug text-slate-500">{label}</th>
                <td className="px-2 py-2 font-bold">{a}</td>
                {real && <td className="px-2 py-2">{b}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card title={t('Trophies and awards')}>
        <div className="flex justify-end gap-1 px-3.5 pb-1 text-xs font-semibold text-slate-500">
          <span className="w-11 text-center">{t('You')}</span>
          {real && <span className="w-11 text-center">{t('Real')}</span>}
        </div>
        <ul>
          {trophies.map((x) => (
            <li key={x.title} className="flex items-center gap-3 border-t border-slate-200 px-3.5 py-2.5">
              <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${x.n ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-400'}`} aria-hidden="true">
                {x.icon}
              </span>
              <span className="min-w-0 flex-1 text-sm font-semibold leading-snug text-slate-900">
                {x.title}
                {x.detail && <span className="block text-[12.5px] font-normal text-slate-600">{x.detail}</span>}
              </span>
              <span className="flex shrink-0 gap-1 font-condensed text-[26px] font-bold leading-none tabular-nums">
                <span className="w-11 text-center">{x.n}</span>
                {real && <span className="w-11 text-center text-slate-500">{x.real}</span>}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {best && (
        <Card title={t('Best marks')}>
          <dl className="text-[13px] text-slate-600">
            {[
              [t('Best record'), `${best.closed!.w}-${best.closed!.l}, ${seasonShort(best.season)}`],
              ...(streak > 1 ? [[t('Titles in a row'), String(streak)]] : []),
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 border-t border-slate-200 px-3.5 py-2.5">
                <dt className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {k}
                </dt>
                <dd className="font-condensed text-[17px] font-bold tabular-nums text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
      {otherNote}
      {!real && ERA.id !== 'modern' && <p className="mt-1 px-1 text-[12.5px] leading-snug text-slate-500">{t('The comparison with real life appears when every closed season has real data for this team.')}</p>}
    </div>
  );
}
