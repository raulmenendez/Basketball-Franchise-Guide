import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { usePrefs } from '../i18n/PreferencesContext';
import { addDays } from '../utils/agenda';
import { placeOrdinal } from '../utils/gameNews';
import { conferenceCuts } from '../utils/standings';
import { type SeasonView, standingIn } from '../utils/seasonView';
import type { Storyline, Tone } from '../utils/storylines';
import { Signs } from './Board';
import { HEAD, TEXT, TITLE } from './LeagueStories';
import { useTableTeam } from './RealLeague';
import { RosterBox, RosterHead, RosterHero, RosterSection } from './RosterArt';

/** Closed stories shown before unfolding the rest. */
const CLOSED = 2;
const DOT: Record<Tone, string> = { ok: 'bg-[#15803d] dark:bg-[#4ade80]', bad: 'bg-[#b91c1c] dark:bg-[#ff8a80]', plain: 'bg-slate-400' };

const spanOf = (view: SeasonView, from: string, to?: string) => (to && to !== from ? `${view.voice.date(from)} – ${view.voice.date(to)}` : view.voice.date(from));

/** The stories of your season that last for weeks, chapter by chapter: the open ones in full, the first one in large, and the ones that are over, folded. */
export function StorylineCards({ view, list, over }: { view: SeasonView; list: Storyline[]; /** The season is over */ over?: boolean }) {
  const { t } = usePrefs();
  const [all, setAll] = useState(false);
  const team = useTableTeam(view.season)(view.me);
  const [first, ...rest] = list.filter((s) => s.open);
  const closed = list.filter((s) => !s.open);
  const kicker = (s: Storyline) => `${t('Open story')} · ${s.chapters.length === 1 ? t('1 chapter') : t('{n} chapters', { n: s.chapters.length })}`;
  return (
    <div className="space-y-3">
      {first && (
        <RosterHero team={team} kicker={kicker(first)} name={first.title}>
          <p className="rt-text">{first.text}</p>
          <Told view={view} story={first} />
        </RosterHero>
      )}
      {rest.map((s) => (
        <RosterBox key={s.id}>
          <RosterSection>{kicker(s)}</RosterSection>
          <div className="rt-body">
            <h3 className={TITLE}>{s.title}</h3>
            <p className="rt-text mt-1">{s.text}</p>
            <Told view={view} story={s} />
          </div>
        </RosterBox>
      ))}
      {closed.length > 0 && (
        <>
          <RosterHead title={over ? t('The stories of the year') : t('Closed stories')} />
          <RosterBox>
            <div className="px-3">
              {(all ? closed : closed.slice(0, CLOSED)).map((s) => <Closed key={s.id} view={view} story={s} />)}
              {closed.length > CLOSED && (
                <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="rt-foot !mt-0">
                  {all ? t('See only the latest') : t('See {n} more', { n: closed.length - CLOSED })}
                  <ChevronDown className={`h-4 w-4 transition-transform ${all ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
              )}
            </div>
          </RosterBox>
        </>
      )}
    </div>
  );
}

/** A story that is over: its chapters unfold in place. */
function Closed({ view, story }: { view: SeasonView; story: Storyline }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-slate-200 last:border-b-0">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="block w-full cursor-pointer py-3 text-left">
        <span className="flex items-start justify-between gap-3">
          <b className={TITLE}>{story.title}</b>
          <span className="mt-1 inline-flex shrink-0 items-center gap-0.5 text-[13px] text-slate-500">
            {spanOf(view, story.from, story.to)}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
          </span>
        </span>
        <span className={`mt-1 block ${TEXT}`}>{story.text}</span>
      </button>
      {open && <div className="pb-3.5"><Told view={view} story={story} /></div>}
    </div>
  );
}

/** What a story has inside: its chart, its chapters and how it can end. */
function Told({ view, story }: { view: SeasonView; story: Storyline }) {
  const { t } = usePrefs();
  const chapter = 'relative pb-4 pl-6 last:pb-0 not-last:before:absolute not-last:before:bottom-0 not-last:before:left-[5px] not-last:before:top-[22px] not-last:before:w-0.5 not-last:before:bg-slate-200';
  const dot = 'absolute left-0 top-[5px] h-3 w-3 rounded-full';
  return (
    <>
      {story.kind === 'slump' && <PlaceChart view={view} story={story} />}
      <ol className="mt-3.5">
        {story.chapters.map((c, i) => (
          <li key={i} className={chapter}>
            <i className={`${dot} ${DOT[c.tone]}`} aria-hidden="true" />
            <span className="block text-[13px] leading-snug text-slate-500">{spanOf(view, c.day, c.to)}</span>
            <h4 className={`${TITLE} text-[18px]`}>{c.title}</h4>
            <p className={TEXT}>{c.text}</p>
          </li>
        ))}
        {story.next && (
          <li className={chapter}>
            <i className={`${dot} border-2 border-slate-400 bg-white`} aria-hidden="true" />
            <h4 className={`${TITLE} text-[18px]`}>{t('To be continued')}</h4>
            <p className={TEXT}>{story.next}.</p>
          </li>
        )}
      </ol>
      {story.ends.length > 0 && (
        <>
          <h4 className={`${HEAD} mt-4`}>{t('How it can end')}</h4>
          <Signs list={story.ends} />
        </>
      )}
    </>
  );
}

/** Days before the story the chart starts at, to see where it came from. */
const LEAD_IN = 45;
const W = 360, H = 150, LEFT = 34, RIGHT = 50, TOP = 14, BOTTOM = 28;

/** Your place in the conference in every standings you read around the story. */
function PlaceChart({ view, story }: { view: SeasonView; story: Storyline }) {
  const { t, lang } = usePrefs();
  const { date } = view.voice;
  const list = view.tables
    .filter((x) => x.day >= addDays(story.from, -LEAD_IN) && (!story.to || x.day <= addDays(story.to, 3)))
    .flatMap((x) => standingIn(view, x) ?? []);
  // The last standings of each day.
  const points = list.filter((s, i) => s.day !== list[i + 1]?.day);
  if (points.length < 3) return null;
  const cuts = conferenceCuts(view.season);
  const cut = cuts.playIn ?? cuts.direct;
  const at = (d: string) => new Date(`${d}T12:00:00`).getTime();
  const [first, last] = [points[0], points[points.length - 1]];
  const worst = Math.max(cut + 2, ...points.map((p) => p.rank));
  const best = Math.min(...points.map((p) => p.rank));
  const x = (d: string) => LEFT + ((at(d) - at(first.day)) / (at(last.day) - at(first.day))) * (W - LEFT - RIGHT);
  const y = (rank: number) => TOP + ((rank - 1) / (worst - 1)) * (H - TOP - BOTTOM);
  const place = (n: number) => placeOrdinal(lang, n);
  const label = 'fill-slate-500 text-[12px]';
  return (
    <div className="mt-3.5">
      <h4 className={HEAD}>{t('Your place in the conference')}</h4>
      <svg className="block w-full max-w-[560px]" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={points.map((p) => `${date(p.day)}: ${place(p.rank)}`).join(', ')}>
        {y(cut) - y(best) >= 13 && <text className={label} x={0} y={y(best) + 4}>{place(best)}</text>}
        <line x1={LEFT} x2={W - RIGHT} y1={y(cut + 0.5)} y2={y(cut + 0.5)} className="stroke-slate-400" strokeDasharray="4 4" />
        <text className={label} x={0} y={y(cut) + 4}>{place(cut)}</text>
        <polyline points={points.map((p) => `${x(p.day)},${y(p.rank)}`).join(' ')} className="fill-none stroke-slate-900" strokeWidth={2.5} strokeLinejoin="round" />
        {points.map((p) => (
          <circle key={p.day} cx={x(p.day)} cy={y(p.rank)} r={p === last ? 5 : 3} className={p.zone > 0 ? 'fill-[#15803d] dark:fill-[#4ade80]' : 'fill-[#b91c1c] dark:fill-[#ff8a80]'}>
            <title>{`${date(p.day)}: ${place(p.rank)}`}</title>
          </circle>
        ))}
        <text className="fill-slate-900 text-[13px] font-bold" x={x(last.day) + 9} y={y(last.rank) + 4}>{place(last.rank)}</text>
        <text className={label} x={LEFT} y={H - 4}>{date(first.day)}</text>
        <text className={label} x={W - RIGHT} y={H - 4} textAnchor="end">{date(last.day)}</text>
      </svg>
      <p className="mt-1.5 text-[12.5px] leading-snug text-slate-500">
        {cuts.playIn ? t('One dot for each standings you have read. In red, out of the play-in.') : t('One dot for each standings you have read. In red, out of the playoffs.')}
      </p>
    </div>
  );
}
