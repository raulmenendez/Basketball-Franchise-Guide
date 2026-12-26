import { GraduationCap } from 'lucide-react';
import { useMemo } from 'react';
import { ERA, isCurrentSeason, PLAYERS_DATABASE, TEAM_MAP } from '../data/era';
import { DRAFT_DATES, draftForSeason, DraftPick, draftYearOf, eraTeamId } from '../data/draft';
import { getPlayerHonor } from '../data/playerHonors';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState, SeasonId } from '../types/nba';
import { HonorBadge } from './HonorBadge';
import { TeamCrest } from './TeamCrest';
import { teamFullName } from '../teamLook';

const normName = (name: string) =>
  name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');

const slug = (name: string, apostrophe: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/'/g, apostrophe)
    .replace(/\./g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Honor lookup by name: Legend/HOF list first (both id styles), then the dataset's HOF flag. */
function honorId(pick: DraftPick): string | undefined {
  for (const id of [slug(pick.name, ''), slug(pick.name, '-')]) if (getPlayerHonor(id)) return id;
  return undefined;
}

const seasonOfEndYear = (y: number) => `${y - 1}-${String(y % 100).padStart(2, '0')}` as SeasonId;

function PickRow({ pick, inApp, draftYear, season }: { pick: DraftPick; inApp: boolean; draftYear: number; season: SeasonId }) {
  const { t } = usePrefs();
  const teamId = eraTeamId(ERA.id, pick.team);
  const debutId = pick.debutTeam ? eraTeamId(ERA.id, pick.debutTeam) : '';
  const debutSeason = pick.debutYear ? seasonOfEndYear(pick.debutYear) : undefined;
  const draftTeam = TEAM_MAP[teamId] ? teamFullName(teamId, season, true) : '';
  const debutTeam = debutId && TEAM_MAP[debutId] && debutSeason ? teamFullName(debutId, debutSeason, true) : '';
  // Same franchise under a new name (Clippers 1984, Grizzlies 2001, Thunder 2008) is a move, not a trade.
  const otherTeam = debutTeam && debutId !== teamId ? debutTeam : '';
  const late = pick.debutYear > draftYear + 1;
  const hid = honorId(pick);

  const facts: string[] = [];
  if (pick.allStar) facts.push(t('All-Star ×{n}', { n: pick.allStar }));
  else if (pick.allNba) facts.push(t('All-NBA ×{n}', { n: pick.allNba }));

  return (
    <li className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
      <div className="w-9 shrink-0 text-center">
        <div className="font-condensed text-2xl font-extrabold leading-none text-slate-900 tabular-nums">{pick.pick}</div>
        <div className="font-condensed text-[10px] font-semibold tracking-wide text-slate-400 uppercase mt-0.5 whitespace-nowrap">
          {pick.round === 1 ? t('Pick') : t('2nd rd')}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-[15px] text-slate-900">{pick.name}</span>
          {hid ? (
            <HonorBadge playerId={hid} />
          ) : (
            pick.hof && (
              <span className="inline-flex items-center shrink-0 px-1.5 rounded-full border border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-400/70 text-[10.5px] font-bold leading-4 tracking-wider">
                HOF
              </span>
            )
          )}
        </div>
        <div className="text-xs text-slate-500 mt-0.5">
          {[pick.pos, pick.college].filter(Boolean).join(' · ')}
          {facts.length > 0 && (
            <>
              {' · '}
              <span className="font-semibold text-indigo-700 dark:text-indigo-300">{facts.join(' · ')}</span>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
          {inApp ? (
            <span className="text-[11px] font-semibold rounded-md px-1.5 py-px bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              ✓ {t('In the app')}
            </span>
          ) : (
            <span className="text-[11px] font-semibold rounded-md px-1.5 py-px bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              {t('Not tracked · create if missing')}
            </span>
          )}
          {otherTeam && (
            <span className="text-[11px] text-slate-600">
              {t('Debuts with {team}', { team: otherTeam })}
            </span>
          )}
          {late && debutSeason && (
            <span className="text-[11px] text-slate-600">{t('Debuts in {season}', { season: debutSeason })}</span>
          )}
          {!pick.debutYear && <span className="text-[11px] text-slate-600">{t('Never played in the NBA')}</span>}
        </div>
      </div>
      <div className="shrink-0 flex items-center gap-1" title={draftTeam || pick.team}>
        {draftTeam ? <TeamCrest teamId={teamId} season={season} real /> : <span className="font-mono text-xs text-slate-500">{pick.team}</span>}
        {otherTeam && (
          <>
            <span className="text-brand-ink font-bold text-sm" aria-hidden="true">→</span>
            <TeamCrest teamId={debutId} season={debutSeason} real />
          </>
        )}
      </div>
    </li>
  );
}

/**
 * Stars of the draft held at the end of the active season: the top 5 picks and every
 * later pick who became an All-Star, All-NBA, Hall of Famer or a long-time starter,
 * with the team that drafted him and, if different, the team he debuted with.
 */
export function DraftStars({ state }: { state: LeagueLedgerState }) {
  const { t, lang } = usePrefs();
  const season = state.activeSeason;
  const year = draftYearOf(season);
  const picks = draftForSeason(season);
  const nextSeason = seasonOfEndYear(year + 1);

  const tracked = useMemo(() => {
    const names = new Set(PLAYERS_DATABASE.map((p) => normName(p.name)));
    for (const p of state.customPlayers ?? []) names.add(normName(p.name));
    return names;
  }, [state.customPlayers]);

  const top = picks.filter((p) => p.pick <= 5);
  const gems = picks.filter((p) => p.pick > 5);
  const first = top[0];
  const firstId = first ? eraTeamId(ERA.id, first.team) : '';
  const firstTeam = firstId && TEAM_MAP[firstId] ? teamFullName(firstId, season, true) : '';
  const date = DRAFT_DATES[year];
  const dateLabel = date
    ? new Date(`${date}T12:00:00`).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' })
    : String(year);

  const list = (rows: DraftPick[]) => (
    <ul className="space-y-2">
      {rows.map((p) => (
        <PickRow key={`${p.pick}-${p.name}`} pick={p} season={season} draftYear={year} inApp={tracked.has(normName(p.name))} />
      ))}
    </ul>
  );

  return (
    <div className="max-w-3xl">
      <header className="mb-4">
        <div className="text-xs font-medium text-slate-500 mb-1 flex items-center gap-1.5">
          <GraduationCap className="w-3.5 h-3.5" />
          {t(ERA.name)} · {t('Draft {year}', { year })}
        </div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          {t('Stars of the {year} Draft', { year })}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isCurrentSeason(season)
            ? t('Held on {date}, at the end of the season. Its rookies play from the next one.', { date: dateLabel })
            : t(date ? 'Held on {date}, at the end of the {season} season. Its rookies play from {next}.' : 'Held at the end of the {season} season. Its rookies play from {next}.', {
                date: dateLabel,
                season,
                next: nextSeason,
              })}
        </p>
      </header>

      {picks.length === 0 ? (
        <p className="text-sm text-slate-600">{t('No draft data for this season yet.')}</p>
      ) : (
        <>
          <div className="mb-5 rounded-xl border border-slate-200 border-l-4 border-l-brand-orange bg-white px-3 py-2.5 text-[13px] leading-snug text-slate-700">
            <strong className="text-slate-900">{t('To match real life:')}</strong>{' '}
            {t('load the {year} class (Scouting › Load Draft Class).', { year })}{' '}
            {first && firstTeam &&
              t('If the 2K lottery sends {name} to another team, trade him to {team} with Trade Override.', {
                name: first.name,
                team: firstTeam,
              })}
          </div>

          <h2 className="font-condensed text-[15px] font-bold uppercase tracking-wider text-slate-500 mb-2 px-0.5">{t('Top 5')}</h2>
          {list(top)}

          {gems.length > 0 && (
            <>
              <h2 className="font-condensed text-[15px] font-bold uppercase tracking-wider text-slate-500 mt-6 mb-2 px-0.5">
                {t('Gems outside the top 5')}
              </h2>
              {list(gems)}
            </>
          )}

          <p className="mt-5 text-xs text-slate-500">
            {t('Top 5 picks plus every later pick who became an All-Star, made an All-NBA team, entered the Hall of Fame or had a long career. Source: Wikipedia (CC BY-SA 4.0).')}
          </p>
        </>
      )}
    </div>
  );
}
