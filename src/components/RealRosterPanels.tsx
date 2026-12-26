import { ArrowLeftRight, BookOpen, Check, ChevronRight } from 'lucide-react';
import { BenchFold } from './BenchFold';
import { openSources } from './SourcesDialog';
import { ERA } from '../data/era';
import { RosterPlayerEntry } from '../types/nba';
import { usePrefs } from '../i18n/PreferencesContext';
import { RealTeamSeason, RETIRED_LOCATION, TeamComparison } from '../utils/realRosters';

/** "5/5 · 8/9" pill: real starters and real rotation players on the simulated roster. */
export function RealMatchChip({ comparison, compact = false }: { comparison: TeamComparison; compact?: boolean }) {
  const { t } = usePrefs();
  const { startersOnRoster: n, startersTracked: of, rotationOnRoster: rn, rotationTracked: rof } = comparison;
  if (of === 0) return null;
  const complete = n === of && rn === rof;
  const tone = complete
    ? 'bg-emerald-50 text-emerald-700'
    : n >= of - 1
      ? 'bg-amber-50 text-amber-700'
      : 'bg-red-50 text-red-700';
  return (
    <span
      title={t('Real starters · real rotation on your roster')}
      className={`inline-flex items-center gap-1 px-2 h-5 rounded-full text-[11px] font-semibold tabular-nums whitespace-nowrap ${tone}`}
    >
      {compact ? `${n}/${of}` : `${n}/${of} · ${rn}/${rof}`}
      {!compact && complete && <Check className="w-3 h-3" aria-label={t('Complete')} />}
    </span>
  );
}

const recordText = (real: RealTeamSeason, t: ReturnType<typeof usePrefs>['t']) =>
  real.w == null
    ? ''
    : `${real.w}-${real.l}${real.playoffs ? ` · ${t('Playoffs')}` : real.playoffs === false ? ` · ${t('No playoffs')}` : ''}`;

/** Card body for the "Real" mode in the all-teams grid. */
export function RealTeamCardBody({ real }: { real: RealTeamSeason | undefined }) {
  const { t } = usePrefs();
  if (!real) {
    return <p className="mt-3 text-xs text-slate-500">{t('No real-life data for this team and season.')}</p>;
  }
  const starters = real.players.slice(0, 5);
  const bench = real.players.slice(5);
  // Season in progress: no starts nor minutes published yet, so these are the expected ones.
  const expected = real.players.every((p) => p[4] === 0);
  return (
    <>
      <div className="mt-3 space-y-1.5">
        <div className="flex items-baseline justify-between text-[11px] font-semibold text-slate-500 tracking-wide">
          <span>{expected ? t('Expected starting 5') : t('Most frequent starting 5')}</span>
          {!expected && <span className="font-mono font-normal">{t('GS · MIN')}</span>}
        </div>
        <ul className="space-y-1 text-xs">
          {starters.map(([name, pos, , gs, mpg]) => (
            <li key={name} className="flex items-baseline justify-between gap-2">
              <span className="font-medium text-slate-900 truncate">{name}</span>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                {pos}{mpg > 0 && ` · ${gs} · ${mpg.toFixed(1)}`}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {bench.length > 0 && (
        <BenchFold label={expected ? t('Expected rotation') : t('Rotation (by minutes)')} count={bench.length}>
          {bench.map(([name, pos, , , mpg]) => mpg > 0 ? `${name} (${pos}, ${mpg.toFixed(1)})` : `${name} (${pos})`).join(', ')}
        </BenchFold>
      )}
    </>
  );
}

/** One-line team record shown under the team name in Real mode. */
export function RealRecord({ real }: { real: RealTeamSeason | undefined }) {
  const { t } = usePrefs();
  if (!real || real.w == null) return null;
  return <>{t('Real record: {record}', { record: recordText(real, t) })}</>;
}

interface RealTeamPanelProps {
  teamId: string;
  real: RealTeamSeason | undefined;
  realSeasonText: string;
  /** Present in Live mode: compare the simulated roster with the real one. */
  comparison?: TeamComparison;
  liveEntries?: RosterPlayerEntry[];
  onJumpToTeamTrades?: (teamId: string) => void;
}

/** Team-detail panel: the real roster alone (Real mode) or side by side with your league (Live mode). */
export function RealTeamPanel({
  teamId,
  real,
  realSeasonText,
  comparison,
  liveEntries,
  onJumpToTeamTrades,
}: RealTeamPanelProps) {
  const { t } = usePrefs();
  const compare = !!comparison && !!liveEntries;

  if (!real) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-5 text-sm text-slate-500">
        {t('No real-life data for this team and season.')}
      </div>
    );
  }

  const realList = (
    <ul className="space-y-1">
      {real.players.map((row, i) => {
        const [name, pos, g, gs, mpg] = row;
        const cmp = comparison?.rows[i];
        const tone = !compare
          ? ''
          : !cmp?.player
            ? 'bg-slate-50 text-slate-500'
            : cmp.onRoster || cmp.leftMidSeason
              ? 'bg-emerald-50'
              : 'bg-red-50';
        return (
          <li
            key={name}
            className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs ${tone} ${i === 5 ? 'mt-2' : ''}`}
          >
            <span className="min-w-0">
              <span className={`${i < 5 ? 'font-semibold' : ''} ${compare && !cmp?.player ? '' : 'text-slate-900'}`}>
                {cmp?.player?.name ?? name}
              </span>
              {compare && cmp?.leftMidSeason && (
                <span className="block sm:inline sm:ml-1.5 text-[11px] text-emerald-700">{t('left mid-season, counts')}</span>
              )}
              {compare && cmp?.player && !cmp.onRoster && !cmp.leftMidSeason && (
                <span className="block sm:inline sm:ml-1.5 text-[11px] text-red-700">
                  <span className="sm:hidden">→ </span>
                  <span className="hidden sm:inline">{t('in your league: {team}', { team: '' })}</span>
                  {cmp.liveTeamId === RETIRED_LOCATION ? t('retired') : cmp.liveTeamId ?? t('free agent')}
                </span>
              )}
              {compare && !cmp?.player && (
                <span className="block sm:inline sm:ml-1.5 text-[11px]">{t('not tracked by the app')}</span>
              )}
            </span>
            <span className={`font-mono text-[11px] text-slate-500 tabular-nums shrink-0 ${compare ? 'hidden sm:inline' : ''}`}>
              {pos}
              {g > 0 && (
                <>
                  <span className={compare ? 'hidden sm:inline' : ''}>
                    {' '}· {t('{g} G', { g })} · {t('{gs} GS', { gs })}
                  </span>{' '}
                  · {mpg.toFixed(1)}
                </>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-slate-500 shrink-0" />
            {compare
              ? t('Compare with real {season}', { season: realSeasonText })
              : t('Real {season} roster', { season: realSeasonText })}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {real.w != null && <span className="font-mono tabular-nums">{recordText(real, t)} · </span>}
            {ERA.id === 'modern'
              ? t('Expected five and rotation: last season’s minutes and who leads each game this season.')
              : t('Starters by games started, rotation by minutes.')}{' '}
            <button type="button" onClick={openSources} className="underline decoration-dotted hover:text-slate-700 cursor-pointer">
              {t('Source: Wikipedia (CC BY-SA 4.0).')}
            </button>
          </p>
        </div>
        {compare && comparison && (
          <div className="flex items-center gap-2">
            <RealMatchChip comparison={comparison} />
          </div>
        )}
      </div>

      <div className="p-4 sm:p-6">
        {compare && liveEntries && comparison ? (
          <>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mb-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-700" />{t('matches')}</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-700" />{t('missing from your team')}</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-300" />{t('only in your league / not tracked')}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-6">
              <div className="min-w-0">
                <h4 className="text-xs font-semibold text-slate-700 mb-2">{t('Your league')}</h4>
                <ul className="space-y-1">
                  {liveEntries.map((entry, i) => {
                    const match = comparison.liveMatches.get(entry.player.id);
                    return (
                      <li
                        key={entry.player.id}
                        className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs ${match ? 'bg-emerald-50' : 'bg-slate-50'} ${i === 5 ? 'mt-2' : ''}`}
                      >
                        <span className={`min-w-0 truncate text-slate-900 ${i < 5 ? 'font-semibold' : ''}`}>
                          {entry.player.name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 shrink-0">
                          {match === 'starter' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" aria-label={t('Real starter')} />
                          ) : match === 'rotation' ? (
                            <span className="hidden sm:inline">{t('rotation')}</span>
                          ) : (
                            <span className="hidden sm:inline">{entry.player.pos}</span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-semibold text-slate-700 mb-2">{t('Real {season}', { season: realSeasonText })}</h4>
                {realList}
              </div>
            </div>
            {comparison.rows.some((r) => r.player && !r.onRoster && !r.leftMidSeason) && onJumpToTeamTrades && (
              <button
                type="button"
                onClick={() => onJumpToTeamTrades(teamId)}
                className="mt-4 inline-flex items-center gap-1.5 min-h-9 text-xs font-semibold text-red-700 hover:text-red-800 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {t('Check this team’s pending trades')}
              </button>
            )}
          </>
        ) : (
          realList
        )}
      </div>
    </div>
  );
}

interface RealityMeterProps {
  pct: number;
  /** Tracked real players not on their real team. */
  pending: number;
  onOpenGaps: () => void;
  starters: number;
  startersOf: number;
  rotation: number;
  rotationOf: number;
  seasonText: string;
}

/** League-wide closeness of your simulated league to the real season. */
export function RealityMeter({ pct, pending, onOpenGaps, starters, startersOf, rotation, rotationOf, seasonText }: RealityMeterProps) {
  const { t } = usePrefs();
  const tone = pct >= 85 ? 'bg-emerald-700' : pct >= 65 ? 'bg-amber-700' : 'bg-red-700';
  const text = pct >= 85 ? 'text-emerald-700' : pct >= 65 ? 'text-amber-700' : 'text-red-700';
  return (
    <div className="bg-white border border-slate-200 rounded-lg px-3 sm:px-4 py-2.5">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] sm:text-xs font-semibold text-slate-600">
            {t('Your league vs real NBA {season}', { season: seasonText })}
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden" role="presentation">
            <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className={`font-display text-xl sm:text-2xl font-bold tabular-nums shrink-0 ${text}`}>{pct}%</div>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-mono text-slate-500 tabular-nums">
        <span>{t('{n}/{of} real starters in place', { n: starters, of: startersOf })}</span>
        <span>{t('{n}/{of} rotation', { n: rotation, of: rotationOf })}</span>
      </div>
      <button
        type="button"
        onClick={onOpenGaps}
        className={`mt-2 pt-1.5 w-full flex items-center justify-between gap-2 min-h-9 border-t border-slate-100 text-xs font-semibold text-left cursor-pointer ${pending ? 'text-red-700 hover:text-red-800' : 'text-emerald-700 hover:text-emerald-800'}`}
      >
        <span>
          {pending === 0
            ? t('Every real player on his real team')
            : pending === 1
              ? t('1 player away from his real team')
              : t('{n} players away from their real team', { n: pending })}
        </span>
        <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
          {pending ? t('See what’s missing') : t('Details')}
          <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </button>
    </div>
  );
}

/** One-line version of the meter for the desktop season strip. */
export function RealityStripMeter({ pct, starters, startersOf, rotation, rotationOf, seasonText }: Omit<RealityMeterProps, 'pending' | 'onOpenGaps'>) {
  const { t } = usePrefs();
  const tone = pct >= 85 ? 'bg-emerald-700' : pct >= 65 ? 'bg-amber-700' : 'bg-red-700';
  const text = pct >= 85 ? 'text-emerald-700' : pct >= 65 ? 'text-amber-700' : 'text-red-700';
  return (
    <div className="flex-1 min-w-0 flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2.5 text-xs font-semibold text-slate-600 whitespace-nowrap overflow-hidden">
          {t('Your league vs real NBA {season}', { season: seasonText })}
          <span className="hidden xl:inline font-mono font-normal text-[11px] text-slate-500 tabular-nums truncate">
            {t('{n}/{of} real starters in place', { n: starters, of: startersOf })} · {t('{n}/{of} rotation', { n: rotation, of: rotationOf })}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden" role="presentation">
          <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className={`font-display text-2xl font-bold tabular-nums shrink-0 ${text}`}>{pct}%</div>
    </div>
  );
}

/** «N players away · See what’s missing», above the Agenda column in the season strip. */
export function RealityStripGaps({ pending, onOpenGaps }: Pick<RealityMeterProps, 'pending' | 'onOpenGaps'>) {
  const { t } = usePrefs();
  return (
    <button
      type="button"
      onClick={onOpenGaps}
      className={`w-full h-full flex items-center justify-between gap-2 text-xs font-semibold text-left cursor-pointer ${pending ? 'text-red-700 hover:text-red-800' : 'text-emerald-700 hover:text-emerald-800'}`}
    >
      <span className="truncate">
        {pending === 0
          ? t('Every real player on his real team')
          : pending === 1
            ? t('1 player away from his real team')
            : t('{n} players away from their real team', { n: pending })}
      </span>
      <span className="shrink-0 inline-flex items-center gap-0.5 whitespace-nowrap">
        {pending ? t('See what’s missing') : t('Details')}
        <ChevronRight className="w-3.5 h-3.5" />
      </span>
    </button>
  );
}
