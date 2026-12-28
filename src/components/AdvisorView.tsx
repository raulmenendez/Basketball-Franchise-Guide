import { ArrowLeftRight, ChevronDown, Pencil, X } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';
import { useAdvice } from '../hooks/useAdvice';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import type { LeagueLedgerState } from '../types/nba';
import { endYear, Note, Option, Rated, STRATEGIES, Strategy } from '../utils/advisor';
import type { Contract } from '../utils/gameDay';
import type { CustomTradeSeed } from './CustomTradeModal';
import { HonorBadge } from './HonorBadge';
import { useTableTeam } from './RealLeague';
import { actStyle, longestWord, RosterBox, RosterHead, RosterHero, RosterList, RosterPlayer, RosterRow } from './RosterArt';
import type { TableTeam } from './TableArt';
import { TeamCrest } from './TeamCrest';

interface AdvisorViewProps {
  state: LeagueLedgerState;
  onPrepareTrade: (seed: CustomTradeSeed) => void;
  onSignFreeAgent: (playerId: string, teamId: string) => void;
}

const STRATEGY_LABEL: Record<Strategy, string> = { win: 'Win now', balanced: 'Balanced', rebuild: 'Rebuild' };

/** Millions with one decimal under 10, in the language of the app. */
function useMoney() {
  const { lang } = usePrefs();
  return (n: number, fineBelow = 10) =>
    n.toLocaleString(lang === 'es' ? 'es-ES' : 'en-US', { minimumFractionDigits: 0, maximumFractionDigits: n >= fineBelow ? 0 : 1 });
}

function useNote() {
  const { t } = usePrefs();
  const money = useMoney();
  return (n: Note) => t(n.text, n.vars && typeof n.vars.money === 'number' ? { ...n.vars, money: money(n.vars.money) } : n.vars);
}

/** «SF · 26 years old · ≈35 M$ · last year» */
function useFacts() {
  const { t } = usePrefs();
  const money = useMoney();
  return (r: Rated) =>
    [
      r.player.pos,
      r.age ? t('{n} years old', { n: r.age }) : '',
      `${r.salaryFromUser ? '' : '≈'}${money(r.salary)} M$`,
      r.yearsLeft ? (r.yearsLeft === 1 ? t('last year') : t('{n} years left', { n: r.yearsLeft })) : '',
    ]
      .filter(Boolean)
      .join(' · ');
}

const ovrText = (r: Rated) => (r.unknown ? '?' : r.ovr);
const gainText = (o: Option) => `+${Math.max(1, Math.round(o.gain))}`;
/** Nobody's player: no team colours */
const FREE = { id: '', name: '', color: '#3f4654', color2: '#8a93a5' };

/** Trades → Advisor: what to improve in your team, whom to go after and what to offer. */
export function AdvisorView({ state, onPrepareTrade, onSignFreeAgent }: AdvisorViewProps) {
  const { t } = usePrefs();
  const { teamId, openPicker } = useMyTeam();
  const { fullName } = useTeamLook();
  const money = useMoney();
  const note = useNote();
  const season = state.activeSeason;
  const { advice, failed, strategy, setStrategy, contracts, savePlayer } = useAdvice(state);
  const [editing, setEditing] = useState<Rated | null>(null);
  const [open, setOpen] = useState('');
  const toggle = (id: string) => setOpen((v) => (v === id ? '' : id));
  const facts = useFacts();
  const team = useTableTeam(season);

  if (!teamId) {
    return (
      <Empty text={t('Pick the team you play with and the advisor will tell you what to improve.')}>
        <button type="button" onClick={openPicker} className="mt-3 px-4 min-h-11 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer">
          {t('Choose my team')}
        </button>
      </Empty>
    );
  }
  if (failed) return <Empty text={t('Could not load the advisor. Check your connection and try again.')} />;
  if (!advice) return <Empty text={t('Studying your team…')} />;
  if (!advice.mine.length) return <Empty text={t('Your team has no players this season.')} />;

  const trade = (give: Rated[], teamBId?: string, get?: Rated, pick?: boolean) =>
    onPrepareTrade({
      teamAId: teamId,
      ...(teamBId ? { teamBId } : {}),
      teamAOutgoingPlayerIds: give.map((r) => r.player.id),
      teamBOutgoingPlayerIds: get ? [get.player.id] : [],
      ...(pick ? { teamBPicksIn: `${endYear(season)} 1st Rd Pick` } : {}),
    });
  const actions = { mine: team(teamId), onEdit: setEditing, onTrade: trade, onSign: (r: Rated) => onSignFreeAgent(r.player.id, teamId) };
  const who = (o: Option) => (o.kind === 'free' ? t('Free agent') : team(o.teamId).name);
  // In large, the best option for the first position to improve
  const leadNeed = advice.needs.find((n) => n.options.length);
  const lead = leadNeed?.options[0];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex p-1 bg-slate-100 rounded-lg sm:max-w-md" role="radiogroup" aria-label={t('Strategy')}>
          {STRATEGIES.map((s) => (
            <button key={s} type="button" role="radio" aria-checked={strategy === s} onClick={() => setStrategy(s)}
              className={`flex-1 px-2 min-h-10 rounded-md text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                strategy === s ? 'bg-white text-brand-navy shadow-xs dark:text-brand-cream' : 'text-slate-600 hover:text-slate-900'
              }`}>
              {t(STRATEGY_LABEL[s])}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500">
          {fullName(teamId)} · {t('salaries')} ≈ {money(advice.payroll, 100)} M$
          {advice.cap !== null ? ` · ${t('cap')} ${money(advice.cap, 100)} M$` : ` · ${t('no salary cap yet')}`}
        </p>
      </div>

      {advice.needs.length === 0 && (
        <p className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
          {t('No position is below the league and nobody within reach makes you better. Try another strategy.')}
        </p>
      )}
      {lead && leadNeed && (
        <RosterHero
          team={lead.kind === 'free' ? { ...FREE, abbr: '' } : team(lead.teamId)}
          big={ovrText(lead.target)}
          kicker={`${t('Your best signing')} · ${leadNeed.pos}`}
          name={lead.target.player.name}
          longest={longestWord(lead.target.player.name)}
          line={
            <>
              {who(lead)} · {gainText(lead)} OVR <HonorBadge playerId={lead.target.player.id} />
            </>
          }
        >
          <p className="text-[13px] text-slate-600">{facts(lead.target)}</p>
          <OptionBody o={lead} {...actions} />
        </RosterHero>
      )}
      {advice.needs.map((n) => {
        const others = n.options.filter((o) => o !== lead);
        return (
          <section key={n.pos}>
            <RosterHead title={n.pos} note={n.urgent ? (n === leadNeed ? t('First thing') : t('To improve')) : t('Can get better')} />
            <RosterBox>
              <div className="rt-why">
                <strong>{n.starter ? `${n.starter.player.name} · ${n.level}` : t('No starter')}</strong>
                <span className="block text-slate-500">
                  {t('No. {r} of {of} in the league · average {x}', { r: n.rank, of: n.of, x: Math.round(n.league) })}
                </span>
                <Hints list={n.reasons} />
                {n.options.length === 0 && <p>{t('I see nobody within reach who improves this position with what you can offer.')}</p>}
              </div>
              {others.map((o) => {
                const id = `${n.pos}-${o.target.player.id}`;
                const line = `${who(o)} · ${facts(o.target)}`;
                return (
                  <RosterRow
                    key={id}
                    team={{ ...(o.kind === 'free' ? { ...FREE, abbr: t('FREE') } : team(o.teamId)), name: o.target.player.name }}
                    line={line}
                    openLine={who(o)}
                    mark={<HonorBadge playerId={o.target.player.id} />}
                    gain={gainText(o)}
                    gainTitle={t('What your team gains')}
                    value={ovrText(o.target)}
                    open={open === id}
                    onToggle={() => toggle(id)}
                  >
                    <p className="text-[13px] text-slate-600">{facts(o.target)}</p>
                    <OptionBody o={o} {...actions} />
                  </RosterRow>
                );
              })}
            </RosterBox>
          </section>
        );
      })}

      {advice.sales.length > 0 && (
        <section>
          <RosterHead title={t('Whom you can sell')} />
          <RosterBox>
            {advice.sales.map(({ target, reason, teams }) => {
              const id = `sale-${target.player.id}`;
              return (
                <RosterRow
                  key={id}
                  team={{ ...team(teamId), logo: undefined, abbr: target.player.pos, name: target.player.name }}
                  line={note(reason)}
                  openLine={facts(target)}
                  mark={<HonorBadge playerId={target.player.id} />}
                  value={ovrText(target)}
                  open={open === id}
                  onToggle={() => toggle(id)}
                >
                  <p className="text-sm">{note(reason)}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="text-xs text-slate-500">{t('He would make better:')}</span>
                    {teams.map((other) => (
                      <button key={other} type="button" onClick={() => trade([target], other)}
                        aria-label={t('Prepare trade with {team}', { team: fullName(other) })}
                        className="inline-flex items-center gap-1.5 min-h-11 px-2.5 rounded-md border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50">
                        <TeamCrest teamId={other} size="sm" />
                        {other}
                        <ArrowLeftRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      </button>
                    ))}
                    <EditButton r={target} onEdit={setEditing} labelled />
                  </div>
                </RosterRow>
              );
            })}
          </RosterBox>
        </section>
      )}

      {advice.renewals.length > 0 && (
        <section>
          <RosterHead title={t('Contracts that end')} />
          <RosterBox>
            <ul>
              {advice.renewals.map(({ target, keep, reason, source }) => (
                <PlayerLine key={target.player.id} r={target} team={team(teamId)} onEdit={setEditing}>
                  <span className={`block font-semibold ${keep ? 'text-emerald-700' : 'text-amber-700'}`}>{note(reason)}</span>
                  {source === 'real' && <span className="block">{t('In real life he changed team that summer. Check his years in your 2K.')}</span>}
                </PlayerLine>
              ))}
            </ul>
          </RosterBox>
        </section>
      )}

      <details className="group">
        <summary className="flex items-center gap-2 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          <span className="flex-1 min-w-0">
            <RosterHead title={t('Fine-tune your players')} />
          </span>
          <ChevronDown className="w-4 h-4 mb-2 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <p className="mb-2 text-xs text-slate-500">{t('Tap a player to type his OVR, salary and years from your 2K. The more you type, the better the advice.')}</p>
        <RosterBox>
          <ul>
            {advice.mine.map((r) => (
              <PlayerLine key={r.player.id} r={r} team={team(teamId)} onEdit={setEditing} />
            ))}
          </ul>
        </RosterBox>
      </details>

      <details className="text-sm text-slate-600">
        <summary className="min-h-11 flex items-center font-medium cursor-pointer">{t('How does it work it out?')}</summary>
        <div className="space-y-2 pb-2">
          <p>{t('It compares your best five with the average of the league at each position and looks for who makes you better without opening another hole. For the offer it takes into account what the other team wants: those rebuilding prefer youth and picks, contenders want help now, division rivals ask for more and stars are not for sale. Your best player is never offered.')}</p>
          <p>{t('OVR, salaries and prices are estimates of the app, not the ones in your 2K: if they say no, add a piece. Salaries must be within 25% of each other. How far a youngster gets is what he did in real life, when it is known.')}</p>
          <p>{t('These moves are not the real ones: if you make them, your league will look less like real life.')}</p>
        </div>
      </details>

      {editing && (
        <PlayerEditor
          key={editing.player.id}
          r={editing}
          contract={contracts[editing.player.id] ?? {}}
          seasonEnd={endYear(season)}
          onClose={() => setEditing(null)}
          onSave={(value, contract) => {
            savePlayer(editing.player.id, value, contract);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

const Empty = ({ text, children }: { text: string; children?: ReactNode }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
    <p className="text-sm text-slate-600">{text}</p>
    {children}
  </div>
);

interface Actions {
  /** Your team, for the colours */
  mine: TableTeam;
  onEdit: (r: Rated) => void;
  onTrade: (give: Rated[], teamId: string, get: Rated, pick: boolean) => void;
  onSign: (r: Rated) => void;
}

function Hints({ list }: { list: Note[] }) {
  const note = useNote();
  if (!list.length) return null;
  return (
    <ul className="rt-hints">
      {list.map((n) => (
        <li key={note(n)} className={n.tone}>{note(n)}</li>
      ))}
    </ul>
  );
}

function EditButton({ r, onEdit, labelled }: { r: Rated; onEdit: (r: Rated) => void; labelled?: boolean }) {
  const { t } = usePrefs();
  const label = t('Type his numbers from your 2K');
  return (
    <button type="button" className={labelled ? 'inline-flex items-center gap-1.5 min-h-11 px-2 text-xs font-semibold text-slate-600' : 'rt-dots'} onClick={() => onEdit(r)} title={label} aria-label={`${label}: ${r.player.name}`}>
      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
      {labelled && t('Edit numbers')}
    </button>
  );
}

/** What to offer for him, what to bear in mind and the button to do it. */
function OptionBody({ o, mine, onEdit, onTrade, onSign }: { o: Option } & Actions) {
  const { t, pick } = usePrefs();
  const money = useMoney();
  return (
    <>
      {o.kind === 'trade' && (
        <>
          <div className="rt-cap mt-2">
            <span>{t('Offer')}</span>
          </div>
          <RosterList
            team={mine}
            players={[
              ...o.offer.map((r) => ({
                id: r.player.id,
                pos: r.player.pos,
                name: r.player.name,
                extra: r.age ? t('{n} years old', { n: r.age }) : undefined,
                value: ovrText(r),
                onClick: () => onEdit(r),
              })),
              ...(o.pick ? [{ id: 'pick', pos: '+', name: pick('1st Rd Pick') }] : []),
            ]}
          />
          <p className="mt-1 text-xs text-slate-500">{t('Salaries: you send ≈{a} M$, you get ≈{b} M$', { a: money(o.salaryOut), b: money(o.salaryIn) })}</p>
        </>
      )}
      <Hints list={o.notes} />
      <div className="rt-sign mt-2" style={actStyle(mine.color)}>
        <button type="button" onClick={() => (o.kind === 'free' ? onSign(o.target) : onTrade(o.offer, o.teamId, o.target, o.pick))}>
          {o.kind === 'free' ? t('Sign for {team}', { team: mine.name }) : t('Prepare this trade')}
        </button>
        <button type="button" className="second" onClick={() => onEdit(o.target)} title={t('Type his numbers from your 2K')}>
          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          {t('Edit numbers')}
        </button>
      </div>
    </>
  );
}

/** One of your players; the pencil opens his numbers. */
function PlayerLine({ r, team, onEdit, children }: { r: Rated; team: TableTeam; onEdit: (r: Rated) => void; children?: ReactNode }) {
  const facts = useFacts();
  return (
    <RosterPlayer
      team={team}
      num={r.player.pos}
      name={
        <button type="button" className="text-left" onClick={() => onEdit(r)}>
          {r.player.name} <HonorBadge playerId={r.player.id} />
        </button>
      }
      sub={
        <>
          {facts(r)}
          {children}
        </>
      }
      value={<span className={r.ovrFromUser ? 'text-brand-ink' : undefined}>{ovrText(r)}</span>}
    >
      <EditButton r={r} onEdit={onEdit} />
    </RosterPlayer>
  );
}

/** Accepts 12.5 and 12,5; undefined when empty or not a number. */
const num = (s: string) => {
  const v = Number(s.trim().replace(',', '.'));
  return s.trim() && Number.isFinite(v) && v >= 0 ? v : undefined;
};

/** OVR, salary and years of a player as they are in your 2K (empty = the app's estimate). */
function PlayerEditor({ r, contract, seasonEnd, onClose, onSave }: {
  r: Rated;
  contract: Contract;
  seasonEnd: number;
  onClose: () => void;
  onSave: (ovr: number | null, contract: Contract) => void;
}) {
  const { t, lang } = usePrefs();
  const money = useMoney();
  const [ovr, setOvr] = useState(r.ovrFromUser ? String(r.ovr) : '');
  const [salary, setSalary] = useState(contract.salary === undefined ? '' : String(contract.salary).replace('.', lang === 'es' ? ',' : '.'));
  const [years, setYears] = useState(r.yearsLeft ? String(r.yearsLeft) : '');
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = () => {
    const y = num(years);
    onSave(num(ovr) ?? null, {
      ...(num(salary) !== undefined ? { salary: num(salary) } : {}),
      ...(y ? { until: seasonEnd + Math.min(7, Math.round(y)) - 1 } : {}),
    });
  };
  const field = (id: string, label: string, value: string, set: (v: string) => void, placeholder: string, mode: 'numeric' | 'decimal') => (
    <label className="flex-1 min-w-0 text-xs font-medium text-slate-600" htmlFor={id}>
      {label}
      <input id={id} type="text" inputMode={mode} value={value} placeholder={placeholder} onChange={(e) => set(e.target.value)}
        className="mt-1 w-full h-11 px-3 rounded-md border border-slate-200 bg-white text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400" />
    </label>
  );
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/50" role="dialog" aria-modal="true" aria-labelledby="advisor-player" onClick={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); save(); }} onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <h2 id="advisor-player" className="font-display text-lg font-bold text-slate-900">{r.player.name}</h2>
            <p className="text-xs text-slate-500">{t('Type what you see in your 2K. Leave it empty to use the estimate.')}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t('Close')} className="-mr-2 -mt-2 w-11 h-11 inline-flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-4 flex gap-3">
          {field('adv-ovr', 'OVR', ovr, setOvr, r.unknown ? '—' : r.ovrFromUser ? '' : `≈${r.ovr}`, 'numeric')}
          {field('adv-salary', t('Salary (M$)'), salary, setSalary, r.salaryFromUser ? '' : `≈${money(r.salary)}`, 'decimal')}
          {field('adv-years', t('Years left'), years, setYears, '—', 'numeric')}
        </div>
        <p className="mt-2 text-xs text-slate-500">{t('Years: count this season too (1 = his contract ends this season).')}</p>
        <button type="submit" className="mt-4 w-full min-h-11 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer">{t('Save')}</button>
      </form>
    </div>
  );
}
