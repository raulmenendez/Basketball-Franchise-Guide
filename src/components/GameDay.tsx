import { ChevronLeft, ChevronRight, Pencil, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ERA, TEAMS } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import { LeagueLedgerState, SeasonId } from '../types/nba';
import {
  DNA_SKILLS,
  GameKey,
  PlayerProfile,
  SKILL_CHIP,
  SKILL_LABEL,
  Skill,
  gameDayAvailable,
  gameKeys,
  gameSlot,
  startingFive,
  teamDna,
  teamOvr,
  useGameDayData,
  useGameDaySaved,
} from '../utils/gameDay';
import { computeLeagueRosters } from '../utils/rosterEngine';
import { TeamCrest } from './TeamCrest';

/* ------------------------------------------------------------------ */
/* Shared data                                                         */
/* ------------------------------------------------------------------ */

function useMatchup(state: LeagueLedgerState) {
  const season = state.activeSeason;
  const data = useGameDayData(ERA.id, season);
  const { teamId: myTeam, openPicker } = useMyTeam();
  const { saved, setRival, setOvr } = useGameDaySaved(ERA.id);
  const slot = gameSlot(state);
  const rival = saved.rivals[slot] && saved.rivals[slot] !== myTeam ? saved.rivals[slot] : null;
  const rosters = useMemo(() => (data ? computeLeagueRosters(state) : {}), [data, state]);
  const mine = useMemo(
    () => (data && myTeam ? startingFive(rosters[myTeam], data, saved.ovr) : []),
    [data, myTeam, rosters, saved.ovr]
  );
  const theirs = useMemo(
    () => (data && rival ? startingFive(rosters[rival], data, saved.ovr) : []),
    [data, rival, rosters, saved.ovr]
  );
  return {
    season,
    data,
    myTeam,
    openMyTeamPicker: openPicker,
    rival,
    setRival: (id: string | null) => setRival(slot, id),
    setOvr,
    mine,
    theirs,
    keys: useMemo(() => gameKeys(mine, theirs), [mine, theirs]),
  };
}

const lastName = (p: PlayerProfile) => p.player.name.split(' ').slice(1).join(' ') || p.player.name;

const CHIP: Record<Skill, string> = {
  paint: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950 dark:text-orange-200 dark:border-orange-800',
  mid: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950 dark:text-teal-200 dark:border-teal-800',
  three: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-200 dark:border-violet-800',
  reb: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800',
  ast: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950 dark:text-sky-200 dark:border-sky-800',
  blk: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950 dark:text-indigo-200 dark:border-indigo-800',
  stl: 'bg-green-50 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-200 dark:border-green-800',
  def: 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-600',
  score: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800',
};

function Chips({ p, max, align = 'start' }: { p: PlayerProfile; max?: number; align?: 'start' | 'end' }) {
  const { t } = usePrefs();
  const list = max ? p.strengths.slice(0, max) : p.strengths;
  if (!list.length && !p.poorFreeThrows && !p.noData) return null;
  return (
    <div className={`flex flex-wrap gap-1 mt-1 ${align === 'end' ? 'justify-end' : ''}`}>
      {list.map((k) => (
        <span key={k} className={`inline-block text-[10.5px] font-semibold leading-none px-1.5 py-[3px] rounded-full border whitespace-nowrap ${CHIP[k]}`}>
          {t(SKILL_CHIP[k])}
        </span>
      ))}
      {p.poorFreeThrows && (
        <span className="inline-block text-[10.5px] font-semibold leading-none px-1.5 py-[3px] rounded-full border whitespace-nowrap bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800">
          ⚠ {t('FT {pct}%', { pct: Math.round(p.ftp * 100) })}
        </span>
      )}
      {p.noData && <span className="text-[10.5px] text-slate-400">{t('No stats this season')}</span>}
    </div>
  );
}

function Ovr({ p, onEdit }: { p: PlayerProfile; onEdit?: () => void }) {
  const { t } = usePrefs();
  const cls = `inline-flex items-center justify-center min-w-7 h-[22px] px-1 rounded-md text-[13px] font-extrabold tabular-nums shrink-0 ${
    p.ovr >= 90 ? 'bg-[#111827] text-[#fbbf24]' : p.ovr >= 80 ? 'bg-slate-200 text-slate-900' : 'bg-slate-100 text-slate-800'
  } ${p.ovrFromUser ? 'ring-1 ring-brand-orange' : ''}`;
  if (!onEdit) return <span className={cls}>{p.ovr}</span>;
  return (
    <button
      type="button"
      onClick={onEdit}
      className={`${cls} cursor-pointer`}
      title={p.ovrFromUser ? t('OVR from your 2K · tap to change') : t('Estimated OVR · tap to type the one in your 2K')}
    >
      {p.ovr}
    </button>
  );
}

function MatchHeader({ myTeam, rival, mine, theirs, label, onChangeRival }: {
  myTeam: string;
  rival: string;
  mine: PlayerProfile[];
  theirs: PlayerProfile[];
  label: string;
  onChangeRival?: () => void;
}) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  const me = getLook(myTeam);
  const them = getLook(rival);
  return (
    <div className="bg-brand-navy text-[#fff]">
      <div className="flex items-center gap-2 px-3.5 pt-2.5">
        <span className="font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-brand-orange">🏀 {label}</span>
        {onChangeRival && (
          <button type="button" onClick={onChangeRival} className="ml-auto text-[12px] text-[#cbd5e1] hover:text-[#fff] underline underline-offset-2 cursor-pointer">
            {t('Change rival')}
          </button>
        )}
      </div>
      <div className="flex items-center gap-2.5 px-3.5 py-3">
        <TeamCrest teamId={myTeam} size="lg" />
        <div className="min-w-0 leading-tight">
          <div className="font-bold text-[15px] truncate">{me?.name}</div>
          <div className="text-[11.5px] text-[#cbd5e1]">{t('Average')} <b className="text-[#fff]">{teamOvr(mine)}</b></div>
        </div>
        <div className="mx-auto font-condensed text-xl font-bold text-[#cbd5e1]">VS</div>
        <div className="min-w-0 leading-tight text-right">
          <div className="font-bold text-[15px] truncate">{them?.name}</div>
          <div className="text-[11.5px] text-[#cbd5e1]">{t('Average')} <b className="text-[#fff]">{teamOvr(theirs)}</b></div>
        </div>
        <TeamCrest teamId={rival} size="lg" />
      </div>
    </div>
  );
}

function RivalPicker({ season, myTeam, current, onChoose, onClose }: {
  season: SeasonId;
  myTeam: string;
  current: string | null;
  onChoose: (id: string) => void;
  onClose: () => void;
}) {
  const { t } = usePrefs();
  const { getLook } = useTeamLook();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const teams = TEAMS.filter((tm) => tm.id !== myTeam && (!tm.expansionSeason || tm.expansionSeason <= season))
    .map((tm) => ({ id: tm.id, look: getLook(tm.id) }))
    .filter((tm) => tm.look)
    .sort((a, b) => a.look!.city.localeCompare(b.look!.city));
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={t('Who do you play?')}>
      <button type="button" className="absolute inset-0 bg-[#050a14]/55 cursor-default" aria-label={t('Close')} onClick={onClose} />
      <div className="relative w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-2xl px-4 sm:px-6 pt-2 sm:pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl">
        <div className="w-10 h-1 rounded bg-slate-300 mx-auto mb-3 sm:hidden" />
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="font-condensed text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Game Day</div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 leading-snug">{t('Who do you play?')}</h2>
          </div>
          <button type="button" onClick={onClose} className="w-9 h-9 -mr-1 inline-flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0" aria-label={t('Close')}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {teams.map(({ id, look }) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => onChoose(id)}
                aria-pressed={id === current}
                className={`w-full flex items-center gap-2 min-h-11 px-2 py-1.5 rounded-lg border text-left cursor-pointer transition-colors ${
                  id === current ? 'border-brand-orange bg-slate-50 ring-2 ring-brand-orange/30' : 'border-slate-200 hover:border-slate-400'
                }`}
              >
                <TeamCrest teamId={id} size="sm" />
                <span className="min-w-0 leading-tight">
                  <span className="block text-[11px] text-slate-500 truncate">{look!.city}</span>
                  <span className="block text-[13.5px] font-semibold text-slate-900 truncate">{look!.name}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const KeyLine = ({ k }: { k: GameKey }) => {
  const { t } = usePrefs();
  return (
    <div className="flex gap-2 py-1.5 text-[13.5px] leading-snug text-slate-800">
      <span aria-hidden="true">{k.icon}</span>
      <span>{t(k.text, k.vars)}</span>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* A · Card in the Agenda                                              */
/* ------------------------------------------------------------------ */

export function GameDayCard({ state, onOpen }: { state: LeagueLedgerState; onOpen: () => void }) {
  const { t } = usePrefs();
  const m = useMatchup(state);
  const [picking, setPicking] = useState(false);
  if (!gameDayAvailable(ERA.id, m.season) || !m.data) return null;

  const picker = picking && m.myTeam && (
    <RivalPicker
      season={m.season}
      myTeam={m.myTeam}
      current={m.rival}
      onChoose={(id) => {
        m.setRival(id);
        setPicking(false);
      }}
      onClose={() => setPicking(false)}
    />
  );

  // Not ready yet: pick your team, then the rival.
  if (!m.myTeam || !m.rival) {
    return (
      <section className="mt-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 flex items-center gap-2.5" aria-label="Game Day">
        <span className="w-8 h-8 rounded-full bg-brand-navy text-[15px] inline-flex items-center justify-center shrink-0" aria-hidden="true">🏀</span>
        <p className="flex-1 min-w-0 text-[13px] leading-snug text-slate-900">
          <b>Game Day</b>
          <br />
          <span className="text-slate-600">
            {m.myTeam ? t('Who do you play next? See both starting fives and their strengths.') : t('Pick your team to preview your games.')}
          </span>
        </p>
        <button
          type="button"
          onClick={() => (m.myTeam ? setPicking(true) : m.openMyTeamPicker())}
          className="min-h-9 px-3 rounded-lg bg-brand-navy text-[#fff] text-[13px] font-bold cursor-pointer shrink-0"
        >
          {m.myTeam ? t('Pick rival') : t('Your team')}
        </button>
        {picker}
      </section>
    );
  }

  return (
    <section className="mt-2.5 rounded-2xl border border-slate-200 bg-white overflow-hidden" aria-label="Game Day">
      <MatchHeader myTeam={m.myTeam} rival={m.rival} mine={m.mine} theirs={m.theirs} label="Game Day" onChangeRival={() => setPicking(true)} />
      <ul>
        {m.mine.map((p, i) => {
          const q = m.theirs[i];
          if (!q) return null;
          return (
            <li key={p.player.id} className="grid grid-cols-[1fr_24px_1fr] items-start gap-1.5 px-3 py-2 border-t border-slate-100">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Ovr p={p} />
                  <b className="text-[13.5px] text-slate-900 truncate">{lastName(p)}</b>
                </div>
                <Chips p={p} max={2} />
              </div>
              <div className="text-center text-[10px] font-bold text-slate-400 pt-1">{p.player.pos}</div>
              <div className="min-w-0 text-right">
                <div className="flex items-center gap-1.5 justify-end">
                  <b className="text-[13.5px] text-slate-900 truncate">{lastName(q)}</b>
                  <Ovr p={q} />
                </div>
                <Chips p={q} max={2} align="end" />
              </div>
            </li>
          );
        })}
      </ul>
      {m.keys[0] && (
        <div className="px-3 py-1 border-t border-slate-100 bg-slate-50">
          <KeyLine k={m.keys[0]} />
        </div>
      )}
      <div className="px-3 py-2.5 border-t border-slate-100">
        <button type="button" onClick={onOpen} className="w-full min-h-10 rounded-lg bg-brand-navy text-[#fff] text-[13.5px] font-bold cursor-pointer inline-flex items-center justify-center gap-1">
          {t('Full preview')}
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      {picker}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* B · Full preview page                                               */
/* ------------------------------------------------------------------ */

function OvrEditor({ p, onSave, onClose }: { p: PlayerProfile; onSave: (v: number | null) => void; onClose: () => void }) {
  const { t } = usePrefs();
  const [value, setValue] = useState(String(p.ovr));
  const commit = () => {
    const n = Number(value);
    onSave(Number.isFinite(n) && n > 0 ? n : null);
    onClose();
  };
  return (
    <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2 flex flex-wrap items-center gap-2 text-[12.5px]">
      <span className="text-slate-600">{t('OVR of {name} in your 2K', { name: p.player.name })}</span>
      <input
        type="number"
        inputMode="numeric"
        min={40}
        max={99}
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        className="w-16 h-8 rounded-md border border-slate-300 bg-white px-2 text-slate-900 tabular-nums"
      />
      <button type="button" onClick={commit} className="h-8 px-3 rounded-md bg-brand-navy text-[#fff] font-bold cursor-pointer">{t('Save')}</button>
      {p.ovrFromUser && (
        <button type="button" onClick={() => { onSave(null); onClose(); }} className="h-8 px-2 text-slate-500 underline cursor-pointer">
          {t('Use the estimate')}
        </button>
      )}
    </div>
  );
}

function Duel({ p, q, onSetOvr }: { p: PlayerProfile; q: PlayerProfile; onSetOvr: (id: string, v: number | null) => void }) {
  const [editing, setEditing] = useState<PlayerProfile | null>(null);
  return (
    <li className="py-2.5 border-t border-slate-100 first:border-t-0">
      <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Ovr p={p} onEdit={() => setEditing(editing === p ? null : p)} />
            <b className="text-[14px] text-slate-900 truncate">{p.player.name}</b>
          </div>
          <Chips p={p} max={3} />
        </div>
        <span className="text-[10px] font-extrabold text-[#fff] bg-slate-400 rounded px-1.5 py-0.5 mt-0.5">{p.player.pos}</span>
        <div className="min-w-0 text-right">
          <div className="flex items-center gap-1.5 justify-end">
            <b className="text-[14px] text-slate-900 truncate">{q.player.name}</b>
            <Ovr p={q} onEdit={() => setEditing(editing === q ? null : q)} />
          </div>
          <Chips p={q} max={3} align="end" />
        </div>
      </div>
      {editing && <OvrEditor key={editing.player.id} p={editing} onSave={(v) => onSetOvr(editing.player.id, v)} onClose={() => setEditing(null)} />}
    </li>
  );
}

export function GameDayPage({ state, onBack }: { state: LeagueLedgerState; onBack: () => void }) {
  const { t, seasonShort } = usePrefs();
  const { getLook } = useTeamLook();
  const m = useMatchup(state);
  const [picking, setPicking] = useState(false);
  const available = gameDayAvailable(ERA.id, m.season);

  const back = (
    <button type="button" onClick={onBack} className="lg:hidden inline-flex items-center gap-1 text-[13px] text-slate-500 hover:text-slate-900 cursor-pointer mb-2">
      <ChevronLeft className="w-4 h-4" />
      {t('Agenda')}
    </button>
  );
  const title = (
    <header className="mb-3">
      <div className="text-xs font-medium text-slate-500 mb-1">
        {t(ERA.name)} · <span className="tabular-nums">{seasonShort(m.season)}</span>
      </div>
      <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Game Day</h1>
    </header>
  );

  if (!available || !m.data || !m.myTeam || !m.rival) {
    return (
      <div className="max-w-2xl lg:mx-auto">
        {back}
        {title}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-[14px] text-slate-700">
          {!available
            ? t('Game Day is only ready for the first season of the Jordan Era (1991-92) for now.')
            : !m.myTeam
              ? t('Pick your team to preview your games.')
              : t('Who do you play next? See both starting fives and their strengths.')}
          {available && (
            <button
              type="button"
              onClick={() => (m.myTeam ? setPicking(true) : m.openMyTeamPicker())}
              className="mt-3 flex min-h-10 px-4 rounded-lg bg-brand-navy text-[#fff] text-[13.5px] font-bold cursor-pointer items-center"
            >
              {m.myTeam ? t('Pick rival') : t('Your team')}
            </button>
          )}
        </div>
        {picking && m.myTeam && (
          <RivalPicker season={m.season} myTeam={m.myTeam} current={m.rival} onChoose={(id) => { m.setRival(id); setPicking(false); }} onClose={() => setPicking(false)} />
        )}
      </div>
    );
  }

  const dnaMine = teamDna(m.mine);
  const dnaTheirs = teamDna(m.theirs);
  const myColor = getLook(m.myTeam)?.primary ?? '#64748b';
  const theirColor = getLook(m.rival)?.primary ?? '#94a3b8';
  const sectionTitle = 'font-condensed text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500';

  return (
    <div className="max-w-2xl lg:mx-auto">
      {back}
      {title}
      <section className="rounded-2xl overflow-hidden border border-slate-200 mb-3">
        <MatchHeader myTeam={m.myTeam} rival={m.rival} mine={m.mine} theirs={m.theirs} label={t('Game preview')} onChangeRival={() => setPicking(true)} />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 mb-3" aria-label={t('Starting five DNA')}>
        <h2 className={sectionTitle}>{t('Starting five DNA')}</h2>
        <ul className="mt-1.5">
          {DNA_SKILLS.map((k) => {
            const a = dnaMine[k];
            const b = dnaTheirs[k];
            return (
              <li key={k} className="grid grid-cols-[26px_1fr_96px_1fr_26px] sm:grid-cols-[28px_1fr_120px_1fr_28px] items-center gap-1.5 my-1.5">
                <span className={`text-[12px] font-bold text-right tabular-nums ${a > b ? 'text-slate-900' : 'text-slate-400'}`}>{a}</span>
                <div className="h-2 rounded bg-slate-100 flex justify-end overflow-hidden">
                  <div className="h-full rounded" style={{ width: `${a}%`, backgroundColor: myColor }} />
                </div>
                <span className="text-[11.5px] text-center font-semibold text-slate-700 leading-tight">{t(SKILL_LABEL[k])}</span>
                <div className="h-2 rounded bg-slate-100 overflow-hidden">
                  <div className="h-full rounded" style={{ width: `${b}%`, backgroundColor: theirColor }} />
                </div>
                <span className={`text-[12px] font-bold tabular-nums ${b > a ? 'text-slate-900' : 'text-slate-400'}`}>{b}</span>
              </li>
            );
          })}
        </ul>
        <p className="text-[11px] text-slate-400 mt-1.5 leading-snug">
          {t('Percentile against the real league in {season} (0–99), average of the starters. Source: Basketball-Reference.', { season: seasonShort(m.season) })}
          {!m.data.zones && <> {t('Paint and mid-range are estimated: there is no shot-zone data before 1996-97.')}</>}
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white px-3.5 pt-3 pb-1 mb-3" aria-label={t('Matchups by position')}>
        <h2 className={sectionTitle}>{t('Matchups by position')}</h2>
        <ul className="mt-1">
          {m.mine.map((p, i) => (m.theirs[i] ? <Duel key={p.player.id} p={p} q={m.theirs[i]} onSetOvr={m.setOvr} /> : null))}
        </ul>
        <p className="text-[11px] text-slate-400 pb-2 leading-snug flex items-start gap-1">
          <Pencil className="w-3 h-3 mt-0.5 shrink-0" />
          {t('OVR is estimated from real stats (the app has no 2K ratings). Tap it to type the one in your 2K.')}
        </p>
      </section>

      {m.keys.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 mb-6" aria-label={t('Keys to the game')}>
          <h2 className={`${sectionTitle} mb-1`}>{t('Keys to the game')}</h2>
          {m.keys.map((k) => (
            <KeyLine key={k.text} k={k} />
          ))}
        </section>
      )}

      {picking && (
        <RivalPicker season={m.season} myTeam={m.myTeam} current={m.rival} onChoose={(id) => { m.setRival(id); setPicking(false); }} onClose={() => setPicking(false)} />
      )}
    </div>
  );
}
