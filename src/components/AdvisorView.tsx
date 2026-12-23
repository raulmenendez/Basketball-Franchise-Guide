import { ArrowLeftRight, ChevronDown, FileSignature, Pencil, PenLine, Target, TrendingDown, Users, X } from 'lucide-react';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { ERA } from '../data/era';
import { useStickyState } from '../hooks/useStickyState';
import { usePrefs } from '../i18n/PreferencesContext';
import { useMyTeam } from '../myTeam';
import { useTeamLook } from '../teamLook';
import type { LeagueLedgerState } from '../types/nba';
import { advise, endYear, Need, Note, Option, Rated, STRATEGIES, Strategy, useAdvisorData } from '../utils/advisor';
import { Contract, usePlayerNotes } from '../utils/gameDay';
import { computeFreeAgentPool, computeLeagueRosters } from '../utils/rosterEngine';
import { useStandings } from '../utils/standings';
import type { CustomTradeSeed } from './CustomTradeModal';
import { HonorBadge } from './HonorBadge';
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

/** Trades → Advisor: what to improve in your team, whom to go after and what to offer. */
export function AdvisorView({ state, onPrepareTrade, onSignFreeAgent }: AdvisorViewProps) {
  const { t } = usePrefs();
  const { teamId, openPicker } = useMyTeam();
  const { fullName } = useTeamLook();
  const money = useMoney();
  const note = useNote();
  const season = state.activeSeason;
  const { data, failed } = useAdvisorData(ERA.id);
  const { ovr, contracts, savePlayer } = usePlayerNotes(ERA.id);
  const standings = useStandings(ERA.id, season);
  const [strategy, setStrategy] = useStickyState<Strategy>(`ui-advisor-${ERA.id}-strategy`, 'balanced', STRATEGIES);
  const [editing, setEditing] = useState<Rated | null>(null);

  const rosters = useMemo(() => computeLeagueRosters(state, 'live'), [state]);
  const freeAgents = useMemo(() => computeFreeAgentPool(state), [state]);
  const advice = useMemo(
    () =>
      data && teamId && rosters[teamId]
        ? advise({ data, season, ovr, contracts, state, teamId, rosters, freeAgents, standings: standings?.rows ?? {}, strategy })
        : null,
    [data, season, ovr, contracts, state, teamId, rosters, freeAgents, standings, strategy]
  );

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
  const actions = { onEdit: setEditing, onTrade: trade, onSign: (r: Rated) => onSignFreeAgent(r.player.id, teamId) };

  return (
    <div className="space-y-4">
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

      <Title icon={Target}>{t('What to improve first')}</Title>
      {advice.needs.length === 0 && (
        <p className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
          {t('No position is below the league and nobody within reach makes you better. Try another strategy.')}
        </p>
      )}
      <div className="space-y-2">
        {advice.needs.map((n, i) => (
          <NeedCard key={`${teamId}-${season}-${n.pos}`} n={n} first={i === 0} startOpen={i < 2} {...actions} />
        ))}
      </div>

      {advice.sales.length > 0 && (
        <>
          <Title icon={TrendingDown}>{t('Whom you can sell')}</Title>
          <ul className="space-y-2">
            {advice.sales.map(({ target, reason, teams }) => (
              <li key={target.player.id} className="bg-white border border-slate-200 rounded-xl p-3">
                <PlayerLine r={target} onEdit={setEditing} />
                <p className="mt-1.5 text-sm text-slate-700">{note(reason)}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="text-xs text-slate-500">{t('He would make better:')}</span>
                  {teams.map((id) => (
                    <button key={id} type="button" onClick={() => trade([target], id)}
                      aria-label={t('Prepare trade with {team}', { team: fullName(id) })}
                      className="inline-flex items-center gap-1.5 min-h-11 px-2.5 rounded-md border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer">
                      <TeamCrest teamId={id} size="sm" />
                      {id}
                      <ArrowLeftRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {advice.renewals.length > 0 && (
        <>
          <Title icon={FileSignature}>{t('Contracts that end')}</Title>
          <ul className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 px-3">
            {advice.renewals.map(({ target, keep, reason, source }) => (
              <li key={target.player.id} className="py-2.5">
                <PlayerLine r={target} onEdit={setEditing} />
                <p className={`mt-1 text-sm ${keep ? 'text-emerald-700' : 'text-amber-700'}`}>{note(reason)}</p>
                {source === 'real' && <p className="text-xs text-slate-500">{t('In real life he changed team that summer. Check his years in your 2K.')}</p>}
              </li>
            ))}
          </ul>
        </>
      )}

      <details className="group bg-white border border-slate-200 rounded-xl">
        <summary className="flex items-center gap-2 px-3 min-h-12 text-sm font-semibold text-slate-900 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          <Users className="w-4 h-4 text-slate-500" aria-hidden="true" />
          {t('Fine-tune your players')}
          <ChevronDown className="w-4 h-4 ml-auto text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <p className="px-3 text-xs text-slate-500">{t('Tap a player to type his OVR, salary and years from your 2K. The more you type, the better the advice.')}</p>
        <ul className="px-3 pb-2 divide-y divide-slate-100">
          {advice.mine.map((r) => (
            <li key={r.player.id} className="py-1"><PlayerLine r={r} onEdit={setEditing} /></li>
          ))}
        </ul>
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

const Title = ({ icon: Icon, children }: { icon: typeof Target; children: ReactNode }) => (
  <h2 className="flex items-center gap-2 pt-1 font-display text-base font-bold text-slate-900">
    <Icon className="w-4 h-4 text-slate-500" aria-hidden="true" />
    {children}
  </h2>
);

interface Actions {
  onEdit: (r: Rated) => void;
  onTrade: (give: Rated[], teamId: string, get: Rated, pick: boolean) => void;
  onSign: (r: Rated) => void;
}

function NeedCard({ n, first, startOpen, ...actions }: { n: Need; first: boolean; startOpen: boolean } & Actions) {
  const { t } = usePrefs();
  const note = useNote();
  const [open, setOpen] = useState(startOpen);
  return (
    <section className={`bg-white border border-slate-200 rounded-xl ${n.urgent ? 'border-l-4 border-l-amber-500' : ''}`}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="w-full flex items-center gap-2.5 p-3 min-h-14 text-left cursor-pointer">
        <span className="shrink-0 w-9 h-9 inline-flex items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-bold text-slate-700">{n.pos}</span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-semibold text-slate-900 leading-snug">
            {n.starter ? `${n.starter.player.name} · ${n.level}` : t('No starter')}
          </span>
          <span className="block text-xs text-slate-500">
            {t('No. {r} of {of} in the league · average {x}', { r: n.rank, of: n.of, x: Math.round(n.league) })}
          </span>
        </span>
        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold ${n.urgent ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
          {n.urgent ? (first ? t('First thing') : t('To improve')) : t('Can get better')}
        </span>
        <ChevronDown className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="px-3 pb-3">
          {n.reasons.length > 0 && <Notes list={n.reasons.map((r) => ({ text: note(r), tone: r.tone }))} />}
          {n.options.length === 0 && (
            <p className="text-sm text-slate-500">{t('I see nobody within reach who improves this position with what you can offer.')}</p>
          )}
          {n.options.map((o) => <OptionRow key={o.target.player.id} o={o} {...actions} />)}
        </div>
      )}
    </section>
  );
}

const Notes = ({ list }: { list: { text: string; tone?: Note['tone'] }[] }) => (
  <ul className="mt-1.5 space-y-0.5 list-disc pl-4 marker:text-slate-300 text-[13px] leading-snug">
    {list.map((x) => (
      <li key={x.text} className={x.tone === 'good' ? 'text-emerald-700' : x.tone === 'bad' ? 'text-amber-700' : 'text-slate-600'}>{x.text}</li>
    ))}
  </ul>
);

function OptionRow({ o, onEdit, onTrade, onSign }: { o: Option } & Actions) {
  const { t, pick } = usePrefs();
  const { fullName } = useTeamLook();
  const money = useMoney();
  const note = useNote();
  return (
    <div className="mt-3 pt-3 border-t border-slate-100">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        {o.kind === 'free' ? (
          <><PenLine className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />{t('Free agent')}</>
        ) : (
          <><TeamCrest teamId={o.teamId} size="sm" /><span className="min-w-0 truncate">{t('Trade with {team}', { team: fullName(o.teamId) })}</span></>
        )}
        <span className="ml-auto shrink-0 font-bold text-emerald-700" title={t('What your team gains')}>+{Math.max(1, Math.round(o.gain))} OVR</span>
      </div>
      <PlayerLine r={o.target} onEdit={onEdit} />
      {o.kind === 'trade' && (
        <div className="mt-1 rounded-lg bg-slate-50 p-2.5">
          <div className="text-xs font-semibold text-slate-500">{t('Offer')}</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {o.offer.map((r) => (
              <button key={r.player.id} type="button" onClick={() => onEdit(r)}
                className="inline-flex items-center gap-1.5 min-h-10 px-2.5 rounded-md border border-slate-200 bg-white text-[13px] text-slate-900 text-left cursor-pointer hover:border-slate-300">
                <b className="font-mono">{r.ovr}</b> {r.player.name}
                <span className="text-xs text-slate-500">{r.player.pos}{r.age ? ` · ${r.age}` : ''}</span>
              </button>
            ))}
            {o.pick && (
              <span className="inline-flex items-center min-h-10 px-2.5 rounded-md border border-dashed border-slate-300 text-[13px] text-slate-700">
                {pick('1st Rd Pick')}
              </span>
            )}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {t('Salaries: you send ≈{a} M$, you get ≈{b} M$', { a: money(o.salaryOut), b: money(o.salaryIn) })}
          </div>
        </div>
      )}
      {o.notes.length > 0 && <Notes list={o.notes.map((x) => ({ text: note(x), tone: x.tone }))} />}
      <button type="button"
        onClick={() => (o.kind === 'free' ? onSign(o.target) : onTrade(o.offer, o.teamId, o.target, o.pick))}
        className="mt-2.5 w-full sm:w-auto px-4 min-h-11 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer">
        {o.kind === 'free' ? t('Sign') : t('Prepare this trade')}
      </button>
    </div>
  );
}

function PlayerLine({ r, onEdit }: { r: Rated; onEdit: (r: Rated) => void }) {
  const { t } = usePrefs();
  const money = useMoney();
  const facts = [
    r.player.pos,
    r.age ? t('{n} years old', { n: r.age }) : '',
    `${r.salaryFromUser ? '' : '≈'}${money(r.salary)} M$`,
    r.yearsLeft ? (r.yearsLeft === 1 ? t('last year') : t('{n} years left', { n: r.yearsLeft })) : '',
  ].filter(Boolean);
  return (
    <button type="button" onClick={() => onEdit(r)} title={t('Type his numbers from your 2K')}
      className="w-full flex items-center gap-3 min-h-12 text-left cursor-pointer">
      <span className={`shrink-0 w-9 text-center font-display text-xl font-bold tabular-nums ${r.ovrFromUser ? 'text-brand-ink' : 'text-slate-900'}`}>
        {r.unknown ? '?' : r.ovr}
      </span>
      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
          <span className="truncate">{r.player.name}</span>
          <HonorBadge playerId={r.player.id} />
        </span>
        <span className="block text-xs text-slate-500">{facts.join(' · ')}</span>
      </span>
      <Pencil className="w-3.5 h-3.5 shrink-0 text-slate-300" aria-hidden="true" />
    </button>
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
