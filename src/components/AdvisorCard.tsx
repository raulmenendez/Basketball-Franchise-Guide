import { ChevronRight } from 'lucide-react';
import { useAdvice } from '../hooks/useAdvice';
import { usePrefs } from '../i18n/PreferencesContext';
import type { LeagueLedgerState } from '../types/nba';
import { useTableTeam } from './RealLeague';
import { RosterBox, RosterHead, RosterPlayer } from './RosterArt';

/** Agenda: the first positions to improve and the best option for each, one tap from the advisor. */
export function AdvisorCard({ state, onOpen }: { state: LeagueLedgerState; onOpen: () => void }) {
  const { t } = usePrefs();
  const team = useTableTeam(state.activeSeason);
  const { advice } = useAdvice(state);
  const top = (advice?.needs ?? []).filter((n) => n.options.length).slice(0, 3);
  if (!top.length) return null;
  return (
    <section className="mt-5">
      <RosterHead title={t('What to improve first')} />
      <RosterBox>
        <ul>
          {top.map((n) => {
            const o = n.options[0];
            const from = o.kind === 'free' ? undefined : team(o.teamId);
            return (
              <RosterPlayer
                key={n.pos}
                team={from ?? { id: '', abbr: '', name: '', color: '#3f4654', color2: '#8a93a5' }}
                num={from ? from.logo ? <img src={from.logo} alt="" draggable={false} /> : from.abbr : <small>{t('FREE')}</small>}
                name={o.target.player.name}
                sub={`${n.pos} · ${from ? t('Trade with {team}', { team: from.name }) : t('Free agent')}`}
                value={o.target.unknown ? '?' : o.target.ovr}
              >
                <span className="rt-gain" title={t('What your team gains')}>
                  +{Math.max(1, Math.round(o.gain))}
                </span>
              </RosterPlayer>
            );
          })}
        </ul>
        <button type="button" onClick={onOpen} className="rt-foot px-3! mt-0!">
          <span>{t('Open the signings advisor')}</span>
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </RosterBox>
    </section>
  );
}
