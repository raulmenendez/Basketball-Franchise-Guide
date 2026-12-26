import { CalendarDays, Check } from 'lucide-react';
import { useState } from 'react';
import { ERA } from '../data/era';
import { usePrefs } from '../i18n/PreferencesContext';
import { LeagueLedgerState } from '../types/nba';
import { postseasonStart } from '../utils/agenda';
import { ownCalendar, SEASON_GAMES } from '../utils/gameDay';
import { useDateFmt, useMatchup } from './GameDay';
import { MovePlayer } from './LineupPhoto';
import { SyncPhotosButton } from './SyncPhotos';

interface Props {
  state: LeagueLedgerState;
  onSetDay: (day: string) => void;
  onMovePlayer?: MovePlayer;
  onOpenCalendar: () => void;
}

/** After the Current Season 2K makes up the schedule: asks for yours, month by month, until it is all in. Never in the Eras. */
export function UploadSchedule(props: Props) {
  return ownCalendar(ERA.id, props.state.activeSeason) ? <Card {...props} /> : null;
}

/** The two games the NBA Cup leaves to be set in December do not keep the card open. */
const WHOLE = SEASON_GAMES - 2;

function Card({ state, onSetDay, onMovePlayer, onOpenCalendar }: Props) {
  const { t, seasonShort } = usePrefs();
  const fmt = useDateFmt();
  const m = useMatchup(state, null, onSetDay);
  const games = m.games.filter(([d]) => d < postseasonStart(m.season)).length;
  const whole = games >= WHOLE;
  // Once the last month is in it stays until you leave, with its review open.
  const [asking] = useState(!whole);
  if (!asking || !m.myTeam) return null;
  const y = Number(m.season.slice(0, 4));
  const months = [10, 11, 12, 1, 2, 3, 4].map((mo) => `${mo > 6 ? y : y + 1}-${String(mo).padStart(2, '0')}`);
  return (
    <section className="mt-2.5 mb-2.5 rounded-2xl border border-slate-200 bg-white p-3" aria-label={t('Your calendar')}>
      <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
        <CalendarDays className="w-4 h-4 shrink-0" aria-hidden="true" />
        {whole ? t('Calendar complete') : games ? t('Complete your calendar') : t('Upload the {season} calendar', { season: seasonShort(m.season) })}
      </h2>
      <p className="mt-1 text-[13px] leading-snug text-slate-600">
        {whole
          ? t('Your {n} games are in.', { n: games })
          : games
            ? t('You have {n} of {total} games. Upload the months that are missing.', { n: games, total: SEASON_GAMES })
            : t('From the second season on, 2K makes up the calendar. Take a photo of each month on its Calendar screen and the app puts your games in.')}
      </p>
      <ul className="mt-2 grid grid-cols-7 gap-1">
        {months.map((mo) => {
          const n = m.games.filter(([d]) => d.startsWith(mo) && d < postseasonStart(m.season)).length;
          return (
            <li key={mo} className={`rounded-lg py-1 text-center ${n ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-slate-100 text-slate-500'}`}>
              <b className="block text-[11.5px] capitalize">{fmt(`${mo}-15`, { month: 'short' })}</b>
              <span className="inline-flex items-center gap-0.5 text-[11.5px] tabular-nums">
                {n ? <><Check className="w-3 h-3" strokeWidth={3} aria-hidden="true" />{n}</> : '–'}
              </span>
            </li>
          );
        })}
      </ul>
      <SyncPhotosButton
        state={state}
        onSetDay={onSetDay}
        onMovePlayer={onMovePlayer}
        ask={{ title: t('Upload photos of the calendar'), text: t('One per month, October to April. You check it before saving.') }}
      />
      <button type="button" onClick={onOpenCalendar} className="mt-1 min-h-9 text-[13px] font-semibold text-slate-700 cursor-pointer">
        {t('Add games by hand')} ›
      </button>
    </section>
  );
}
