import { Download, RotateCcw, Trash2 } from 'lucide-react';
import { ERA, HISTORICAL_RETIREMENTS, HISTORICAL_SIGNINGS } from '../data/era';
import { HISTORICAL_TRADES } from '../data/era';
import { LeagueLedgerState, TradeDecisionStatus } from '../types/nba';
import { resolvePlayer } from '../utils/rosterEngine';
import { usePrefs } from '../i18n/PreferencesContext';

interface TransactionLogViewProps {
  state: LeagueLedgerState;
  onSetDecision: (tradeId: string, status: TradeDecisionStatus) => void;
  onDeleteCustomTrade: (customTradeId: string) => void;
  onSetRetirementDecision: (retirementId: string, status: TradeDecisionStatus) => void;
  onRemoveManualRetirement: (playerId: string) => void;
  onSetSigningDecision: (signingId: string, status: TradeDecisionStatus) => void;
  onRemoveRosterMove: (moveId: string) => void;
  onGoToQueue: () => void;
}

export function TransactionLogView({
  state,
  onSetDecision,
  onDeleteCustomTrade,
  onSetRetirementDecision,
  onRemoveManualRetirement,
  onSetSigningDecision,
  onRemoveRosterMove,
  onGoToQueue,
}: TransactionLogViewProps) {
  const { t, tier, formatDate, formatEventDate, seasonShort, pick, tradeTitle, lang } = usePrefs();
  const single = (en: 'Executed' | 'Retired' | 'Skipped' | 'Signed' | 'Released') =>
    lang === 'es'
      ? { Executed: 'Ejecutado', Retired: 'Retirado', Skipped: 'Omitido', Signed: 'Fichado', Released: 'Cortado' }[en]
      : en;
  const historicalEntries = HISTORICAL_TRADES.filter(
    (tr) => state.decisions[tr.id] === 'executed' || state.decisions[tr.id] === 'skipped'
  ).map((tr) => ({
    kind: 'historical' as const,
    id: tr.id,
    sortDate: tr.date,
    displayDate: formatEventDate(tr.date, tr.displayDate),
    season: tr.season,
    title: tradeTitle(tr.title),
    teams: tr.teamsInvolved.join(' / '),
    status: state.decisions[tr.id] as 'executed' | 'skipped',
    summary: tr.legs
      .map((l) => {
        const assets = [
          ...l.playersIn.map((pid) => resolvePlayer(pid, state.customPlayers)?.name ?? pid),
          ...l.picksIn.map(pick),
        ];
        return `${l.receivingTeamId}: ${assets.join(', ') || t('Cap Relief')}`;
      })
      .join(' | '),
  }));

  const customEntries = state.customTrades.map((ct) => ({
    kind: 'custom' as const,
    id: ct.id,
    sortDate: ct.createdAt,
    displayDate: ct.displayDate,
    season: ct.season,
    title: ct.title,
    teams: ct.teamsInvolved.join(' / '),
    status: 'executed' as const,
    summary: ct.legs
      .map((l) => {
        const assets = [
          ...l.playersIn.map((pid) => resolvePlayer(pid, state.customPlayers)?.name ?? pid),
          ...l.picksIn.map(pick),
        ];
        return `${l.receivingTeamId}: ${assets.join(', ') || t('Cap Relief')}`;
      })
      .join(' | '),
  }));

  const historicalRetirementEntries = HISTORICAL_RETIREMENTS.filter(
    (r) =>
      state.retirementDecisions?.[r.id] === 'executed' ||
      state.retirementDecisions?.[r.id] === 'skipped'
  ).map((r) => {
    const player = resolvePlayer(r.playerId, state.customPlayers);
    return {
      kind: 'historical-retirement' as const,
      id: r.id,
      sortDate: r.date,
      displayDate: formatEventDate(r.date, r.displayDate),
      season: r.season,
      title: t('{player} ({tier} retirement)', { player: player ? player.name : r.playerId, tier: tier(r.tier) }),
      teams: r.teamId,
      status: state.retirementDecisions![r.id] as 'executed' | 'skipped',
      summary: r.summary,
    };
  });

  const manualRetirementEntries = Object.values(state.manualRetirements ?? {}).map((m) => {
    const player = resolvePlayer(m.playerId, state.customPlayers);
    return {
      kind: 'manual-retirement' as const,
      id: m.playerId,
      sortDate:
        state.retirementTimestamps?.[`manual:${m.playerId}`] ?? `${m.season}-99`,
      displayDate: m.displayDate,
      season: m.season,
      title: t('{player} (team retirement)', { player: player ? player.name : m.playerId }),
      teams: m.retiredFromTeamId,
      status: 'executed' as const,
      summary: m.note ?? t('Manually retired from {team} live roster.', { team: m.retiredFromTeamId }),
    };
  });

  const signingEntries = HISTORICAL_SIGNINGS.filter(
    (sg) => state.signingDecisions?.[sg.id] === 'executed' || state.signingDecisions?.[sg.id] === 'skipped'
  ).map((sg) => {
    const player = resolvePlayer(sg.playerId, state.customPlayers);
    return {
      kind: 'signing' as const,
      id: sg.id,
      sortDate: sg.date,
      displayDate: formatEventDate(sg.date, sg.displayDate),
      season: sg.season,
      title: t('{player} signs with {team}', { player: player ? player.name : sg.playerId, team: sg.toTeamId }),
      teams: sg.fromTeamId ? `${sg.fromTeamId} → ${sg.toTeamId}` : sg.toTeamId,
      status: state.signingDecisions![sg.id] as 'executed' | 'skipped',
      summary: sg.summary,
    };
  });

  const rosterMoveEntries = (state.rosterMoves ?? []).map((m) => {
    const player = resolvePlayer(m.playerId, state.customPlayers);
    const name = player ? player.name : m.playerId;
    return {
      kind: 'roster-move' as const,
      id: m.id,
      sortDate: m.createdAt,
      displayDate: m.displayDate,
      season: m.season,
      title:
        m.kind === 'release'
          ? t('{player} released by {team}', { player: name, team: m.teamId })
          : t('{player} signs with {team}', { player: name, team: m.teamId }),
      teams: m.teamId,
      status: 'executed' as const,
      moveKind: m.kind,
      summary:
        m.kind === 'release'
          ? t('Manual release to the free-agent pool.')
          : t('Manual free-agent signing.'),
    };
  });

  const allEntries = [
    ...historicalEntries,
    ...customEntries,
    ...historicalRetirementEntries,
    ...manualRetirementEntries,
    ...signingEntries,
    ...rosterMoveEntries,
  ].sort((a, b) => a.sortDate.localeCompare(b.sortDate));

  type Entry = (typeof allEntries)[number];

  const isRetirementEntry = (entry: Entry) =>
    entry.kind === 'historical-retirement' || entry.kind === 'manual-retirement';

  const renderDecision = (entry: Entry) =>
    entry.status === 'executed' ? (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full ring-1 ring-emerald-200 bg-emerald-50 text-[11px] font-semibold text-emerald-700">
        {isRetirementEntry(entry)
          ? single('Retired')
          : entry.kind === 'signing'
            ? single('Signed')
            : entry.kind === 'roster-move'
              ? single(entry.moveKind === 'release' ? 'Released' : 'Signed')
              : single('Executed')}
      </span>
    ) : (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full ring-1 ring-slate-200 bg-slate-100 text-[11px] font-semibold text-slate-500 line-through decoration-1">
        {single('Skipped')}
      </span>
    );

  const renderKindTag = (entry: Entry) =>
    entry.kind === 'custom' ? (
      <span className="ml-2 text-xs font-normal text-red-700">· {t('Custom')}</span>
    ) : entry.kind === 'manual-retirement' || entry.kind === 'roster-move' ? (
      <span className="ml-2 text-xs font-normal text-red-700">· {t('Manual')}</span>
    ) : null;

  const actionClass =
    'inline-flex items-center gap-1 min-h-11 sm:min-h-7 px-2 sm:px-0 text-xs font-medium cursor-pointer';

  const renderAction = (entry: Entry) =>
    entry.kind === 'historical' ? (
      <button type="button" onClick={() => onSetDecision(entry.id, 'pending')} className={`${actionClass} text-slate-600 hover:text-slate-900`}>
        <RotateCcw className="w-3 h-3" />
        <span>{t('Undo')}</span>
      </button>
    ) : entry.kind === 'custom' ? (
      <button type="button" onClick={() => onDeleteCustomTrade(entry.id)} className={`${actionClass} text-red-700 hover:text-red-800`}>
        <Trash2 className="w-3 h-3" />
        <span>{t('Remove')}</span>
      </button>
    ) : entry.kind === 'signing' ? (
      <button type="button" onClick={() => onSetSigningDecision(entry.id, 'pending')} className={`${actionClass} text-slate-600 hover:text-slate-900`}>
        <RotateCcw className="w-3 h-3" />
        <span>{t('Undo')}</span>
      </button>
    ) : entry.kind === 'roster-move' ? (
      <button type="button" onClick={() => onRemoveRosterMove(entry.id)} className={`${actionClass} text-red-700 hover:text-red-800`}>
        <RotateCcw className="w-3 h-3" />
        <span>{t('Undo')}</span>
      </button>
    ) : entry.kind === 'historical-retirement' ? (
      <button type="button" onClick={() => onSetRetirementDecision(entry.id, 'pending')} className={`${actionClass} text-slate-600 hover:text-slate-900`}>
        <RotateCcw className="w-3 h-3" />
        <span>{t('Undo')}</span>
      </button>
    ) : (
      <button type="button" onClick={() => onRemoveManualRetirement(entry.id)} className={`${actionClass} text-red-700 hover:text-red-800`}>
        <RotateCcw className="w-3 h-3" />
        <span>{t('Restore')}</span>
      </button>
    );

  const handleExportCsv = () => {
    const header = [t('Date'), t('Season'), t('Type'), t('Status'), t('Teams'), t('Title'), t('Details')];
    const rows = allEntries.map((entry) => {
      const typeLabel =
        entry.kind === 'custom'
          ? t('Custom Manual Trade')
          : entry.kind === 'historical'
            ? t('Historical Trade')
            : entry.kind === 'manual-retirement'
              ? t('Manual Retirement')
              : entry.kind === 'signing'
                ? t('Free-Agent Signing')
                : entry.kind === 'roster-move'
                  ? t('Manual Roster Move')
                  : t('Historical Retirement');
      const statusLabel =
        entry.kind === 'historical-retirement' || entry.kind === 'manual-retirement'
          ? entry.status === 'executed'
            ? single('Retired')
            : single('Skipped')
          : entry.kind === 'roster-move'
            ? single(entry.moveKind === 'release' ? 'Released' : 'Signed')
            : entry.kind === 'signing'
              ? entry.status === 'executed'
                ? single('Signed')
                : single('Skipped')
              : entry.status === 'executed'
                ? single('Executed')
                : single('Skipped');
      return [
        `"${entry.displayDate}"`,
        entry.season,
        typeLabel,
        statusLabel,
        entry.teams,
        `"${entry.title.replace(/"/g, '""')}"`,
        `"${entry.summary.replace(/"/g, '""')}"`,
      ];
    });
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ERA.id}-era-transaction-log.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-slate-500 mb-1">
            {t('Commissioner Audit Trail')}
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
            {t('Transaction Log')}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
            {t('Every trade and retirement executed or skipped in your MyNBA simulation, kept separate from your untouched {start} base rosters.', { start: ERA.startLabel })}
          </p>
        </div>

        {allEntries.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-11 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('Download CSV')}</span>
          </button>
        )}
      </div>

      {allEntries.length > 0 ? (
        <>
          {/* Phone: stacked cards */}
          <ul className="sm:hidden space-y-3">
            {allEntries.map((entry) => (
              <li
                key={`m-${entry.kind}-${entry.id}`}
                className="bg-white border border-slate-200 rounded-xl p-4"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono tabular-nums text-slate-600">
                    {entry.displayDate} · {seasonShort(entry.season)}
                  </span>
                  {renderDecision(entry)}
                </div>
                <div className="mt-1.5 font-medium text-slate-900 leading-snug">
                  {entry.title}
                  {renderKindTag(entry)}
                </div>
                <div className="mt-1 font-mono text-[11px] font-semibold text-slate-700">{entry.teams}</div>
                <div className="mt-1 text-xs text-slate-500 leading-relaxed line-clamp-3">
                  {entry.summary}
                </div>
                <div className="mt-2 pt-2 border-t border-slate-100 flex justify-end">
                  {renderAction(entry)}
                </div>
              </li>
            ))}
          </ul>

          {/* Tablet & desktop: table */}
          <div className="hidden sm:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500 tracking-wide uppercase">
                    <th className="py-2.5 pl-5 pr-3 whitespace-nowrap">{t('Date')}</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">{t('Season')}</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">{t('Teams')}</th>
                    <th className="py-2.5 px-3">{t('Transaction & Details')}</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">{t('Decision')}</th>
                    <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">{t('Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {allEntries.map((entry) => (
                    <tr key={`${entry.kind}-${entry.id}`} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pl-5 pr-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap align-top">
                        {entry.displayDate}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap align-top">
                        {seasonShort(entry.season)}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap align-top">
                        {entry.teams}
                      </td>
                      <td className="py-3 px-3 align-top">
                        <div className="font-medium text-slate-900">
                          {entry.title}
                          {renderKindTag(entry)}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 leading-relaxed">{entry.summary}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap align-top">{renderDecision(entry)}</td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap align-top">
                        {renderAction(entry)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t('No transactions logged yet')}
          </h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            {t('Mark historical deals or retirements in your lists, retire a player manually from League Rosters, or create a custom trade to begin tracking your league’s history.')}
          </p>
          <div className="mt-5">
            <button
              type="button"
              onClick={onGoToQueue}
              className="px-4 py-2 min-h-11 sm:min-h-10 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
            >
              {t('Open Trades')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

