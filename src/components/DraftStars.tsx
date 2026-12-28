import { GraduationCap } from 'lucide-react';
import { useMemo } from 'react';
import { ERA, isCurrentSeason, PLAYERS_DATABASE, TEAM_MAP } from '../data/era';
import { DRAFT_DATES, draftForSeason, DraftPick, draftYearOf, eraTeamId } from '../data/draft';
import { getPlayerHonor } from '../data/playerHonors';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState, SeasonId } from '../types/nba';
import { HonorBadge } from './HonorBadge';
import { longestWord, RosterBox, RosterHead, RosterHero, RosterPick } from './RosterArt';
import { teamFullName, useTeamLook } from '../teamLook';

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

/** What the page says about a pick, in the first one in large and in the rows of the others. */
function usePickInfo(season: SeasonId, draftYear: number, tracked: Set<string>) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  return (pick: DraftPick) => {
    const teamId = eraTeamId(ERA.id, pick.team);
    const look = TEAM_MAP[teamId] ? getLook(teamId, season, true) : undefined;
    const debutId = pick.debutTeam ? eraTeamId(ERA.id, pick.debutTeam) : '';
    const debutSeason = pick.debutYear ? seasonOfEndYear(pick.debutYear) : undefined;
    const debutTeam = debutId && TEAM_MAP[debutId] && debutSeason ? teamFullName(debutId, debutSeason, true) : '';
    const hid = honorId(pick);
    return {
      team: { id: teamId, abbr: look?.abbr ?? pick.team, name: look?.name ?? pick.team, logo: look?.logo ?? undefined, color: look?.primary, color2: look?.secondary },
      teamName: look ? teamFullName(teamId, season, true) : pick.team,
      sub: [pick.round === 1 ? '' : t('2nd rd'), pick.pos, pick.college].filter(Boolean).join(' · '),
      honor: hid ? (
        <HonorBadge playerId={hid} />
      ) : (
        pick.hof && (
          <span className="inline-flex items-center shrink-0 px-1.5 rounded-full border border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-400/70 text-[10.5px] font-bold leading-4 tracking-wider">
            HOF
          </span>
        )
      ),
      stars: pick.allStar ? t('All-Star ×{n}', { n: pick.allStar }) : pick.allNba ? t('All-NBA ×{n}', { n: pick.allNba }) : '',
      missing: !tracked.has(normName(pick.name)),
      debut: [
        // Same franchise under a new name (Clippers 1984, Grizzlies 2001, Thunder 2008) is a move, not a trade.
        debutTeam && debutId !== teamId ? t('Debuts with {team}', { team: debutTeam }) : '',
        pick.debutYear > draftYear + 1 && debutSeason ? t('Debuts in {season}', { season: debutSeason }) : '',
        pick.debutYear ? '' : t('Never played in the NBA'),
      ].filter(Boolean),
    };
  };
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

  const infoOf = usePickInfo(season, year, tracked);
  const lead = first && infoOf(first);
  const list = (rows: DraftPick[]) => (
    <RosterBox>
      <ul>
        {rows.map((p) => {
          const { team, teamName, sub, honor, stars, missing, debut } = infoOf(p);
          return (
            <RosterPick
              key={`${p.pick}-${p.name}`}
              team={team}
              title={teamName}
              num={p.pick}
              name={
                <>
                  {p.name} {honor}
                </>
              }
              sub={sub}
              notes={
                (stars || missing || debut.length > 0) && (
                  <>
                    {stars && <span className="font-semibold text-indigo-700 dark:text-indigo-300">{stars}</span>}
                    {missing && <span className="font-semibold text-amber-800 dark:text-amber-300">{t('Not tracked · create if missing')}</span>}
                    {debut.map((x) => (
                      <span key={x}>{x}</span>
                    ))}
                  </>
                )
              }
            />
          );
        })}
      </ul>
    </RosterBox>
  );

  return (
    <div>
      <header className="mb-4">
        <div className="text-xs font-medium text-slate-500 mb-1 flex items-center gap-1.5">
          <GraduationCap className="w-3.5 h-3.5" />
          {t(ERA.name)} · {t('Draft {year}', { year })}
        </div>
        <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          {t('Stars of the {year} Draft', { year })}
        </h1>
        <p className="mt-1 text-sm text-slate-600 max-w-2xl">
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
          {first && lead && (
            <RosterHero
              team={lead.team}
              kicker={`${t('Pick {n}', { n: first.pick })} · ${lead.team.name}`}
              name={first.name}
              longest={longestWord(first.name)}
              line={
                <>
                  {[lead.sub, lead.stars, ...lead.debut].filter(Boolean).join(' · ')} {lead.honor}
                </>
              }
            >
              <p className="rt-tip">
                {lead.missing && <strong className="block text-amber-800 dark:text-amber-300">{t('Not tracked · create if missing')}</strong>}
                <strong>{t('To match real life:')}</strong>{' '}
                {t('load the {year} class (Scouting › Load Draft Class).', { year })}{' '}
                {firstTeam &&
                  t('If the 2K lottery sends {name} to another team, trade him to {team} with Trade Override.', {
                    name: first.name,
                    team: firstTeam,
                  })}
              </p>
            </RosterHero>
          )}

          {top.length > 1 && (
            <section className="mt-6">
              <RosterHead title={t('Top 5')} />
              {list(top.slice(1))}
            </section>
          )}

          {gems.length > 0 && (
            <section className="mt-6">
              <RosterHead title={t('Gems outside the top 5')} />
              {list(gems)}
            </section>
          )}

          <p className="mt-5 text-xs text-slate-500">
            {t('Top 5 picks plus every later pick who became an All-Star, made an All-NBA team, entered the Hall of Fame or had a long career. Source: Wikipedia (CC BY-SA 4.0).')}
          </p>
        </>
      )}
    </div>
  );
}
