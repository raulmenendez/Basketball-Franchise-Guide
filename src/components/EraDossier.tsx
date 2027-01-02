import { isMoveShown } from '../data/keyMoves';
import { Check, Copy, Printer, X } from 'lucide-react';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ERA,
  HISTORICAL_RETIREMENTS,
  HISTORICAL_TRADES,
  PLAYER_MAP,
  SEASON_SLIDER_PROFILES,
  SEASONS,
} from '../data/era';
import { automationSettings, eraControlSettings, GAME_SPEED_TIP, SettingRow } from '../data/eraSetup';
import { usePrefs } from '../i18n/PreferencesContext';
import { Rich } from '../i18n/Rich';

function H2({ num, children }: { num: string; children: ReactNode }) {
  return (
    <h2 className="dossier-h2 font-display text-lg font-bold text-slate-900 border-b-2 border-slate-900 pb-1 mt-8 mb-3">
      <span className="text-red-700 mr-2">{num}</span>
      {children}
    </h2>
  );
}

function H3({ children }: { children: ReactNode }) {
  return <h3 className="font-display text-sm font-semibold text-slate-900 mt-5 mb-2">{children}</h3>;
}

function SettingsTable({ rows, head }: { rows: (SettingRow & { whyVars?: Record<string, string> })[]; head: string[] }) {
  const { t } = usePrefs();
  return (
    <table className="dossier-table w-full text-left border-collapse text-xs">
      <thead>
        <tr className="border-b border-slate-300 text-[11px] uppercase tracking-wide text-slate-500">
          {head.map((h) => (
            <th key={h} className="py-1.5 pr-3 font-semibold">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.setting} className="border-b border-slate-100 align-top">
            <td className="py-1.5 pr-3 font-medium text-slate-900">{r.setting}</td>
            <td className="py-1.5 pr-3 font-mono font-semibold text-slate-900 whitespace-nowrap">{t(r.value)}</td>
            <td className="py-1.5 text-slate-700">
              <Rich text={t(r.why, r.whyVars)} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The whole Era Setup guide as one linear document, with every season's sliders expanded. */
export function DossierDocument() {
  const { t, seasonLabel, eraNote, tradeTitle, showAllMoves } = usePrefs();
  const g = ERA.guide;
  const range = { range: ERA.range };
  const settingHead = [t('MyNBA Setting'), t('Recommended Value'), t('Why It Keeps Total Control')];

  return (
    <article className="dossier text-slate-800 leading-relaxed">
      <header className="border-b-4 border-red-700 pb-3">
        <div className="text-xs font-medium text-slate-500">
          {t('NBA 2K MyNBA {era} Blueprint', { era: t(ERA.name) })}
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          {t('Master Setup & Simulation Dossier ({range})', range)}
        </h1>
      </header>

      {/* 01 */}
      <H2 num="01">{t('League Settings & Annual Draft Classes')}</H2>
      <H3>{t('A. MyNBA Settings (Zero Pre-Edit Roster Method)')}</H3>
      <ol className="list-decimal pl-5 space-y-1.5 text-xs">
        <li>
          <strong>{t(g.step1Title)}.</strong> <Rich text={t(g.step1Body)} />
        </li>
        <li>
          <strong>{t('Enable Trade Override & Approval')}.</strong>{' '}
          <Rich text={t('In **MyNBA Settings > Trade**, turn **Trade Override ON** and **Trade Approval ON** (or turn CPU Trades OFF). This stops AI teams from making random swaps while letting you force exact real-life trades.')} />
        </li>
        <li>
          <strong>{t('Follow Trades & Deadlines')}.</strong>{' '}
          <Rich text={t('As you sim to each date or trade deadline, check the **Trades** tab. Choose **Mark Executed** for historical accuracy, **Skip** for alternate timelines, or **Edit & Apply** if draft classes shifted.')} />
        </li>
      </ol>

      <H3>{t('Trade & Commissioner Control Settings (Prevent CPU-CPU Trades)')}</H3>
      <SettingsTable rows={eraControlSettings()} head={settingHead} />

      <H3>{t('Team Automation Settings (Configured for All Teams)')}</H3>
      <SettingsTable rows={automationSettings()} head={settingHead} />

      <H3>{t(g.partBTitle)}</H3>
      <ol className="list-decimal pl-5 space-y-1.5 text-xs">
        {g.partBSteps.map((st) => (
          <li key={st.label}>
            <strong>{t(st.title)}.</strong> <Rich text={t(st.body)} />
          </li>
        ))}
      </ol>
      <ul className="mt-2 space-y-1 text-xs">
        {g.resources.map((r) => (
          <li key={r.label}>
            <strong>{t(r.label)}</strong> <Rich text={t(r.body)} />
          </li>
        ))}
      </ul>

      {/* 02 */}
      <H2 num="02">{t('Gameplay & Sim Sliders by Year ({range})', range)}</H2>
      <div className="text-xs space-y-1.5">
        <p>
          <strong>{t('Game Speed Pro Tip (42–45 Setting):')}</strong> <Rich text={t(GAME_SPEED_TIP)} />
        </p>
        <p>
          <strong>{t('Quarter Length & Normalization:')}</strong>{' '}
          <Rich text={t('Use **12-Min Sim & Played Quarters** (Normalization OFF), or enable **Normalize Played to Sim Minutes** if you play shorter 6–8 min games.')} />
        </p>
        <p>
          <strong>{t('Key Era Turning Points:')}</strong> <Rich text={t(g.turningPoints)} />
        </p>
      </div>

      {SEASON_SLIDER_PROFILES.map((p) => {
        const b = p.nbaBenchmarks;
        return (
          <section key={p.seasonId} className="dossier-season mt-5">
            <h3 className="font-display text-sm font-bold text-slate-900">{seasonLabel(p.seasonId)}</h3>
            <p className="font-mono text-[11px] text-slate-600 tabular-nums">
              {t('NBA Avg PPG')} {b.ppg} · {t('League Pace')} {b.pace} · {t('2K Game Speed')} {b.gameSpeed} ·{' '}
              {t('3PA / Game')} {b.threePa} · {t('League 3P%')} {b.threePct} · {t('FTA / Game')} {b.fta}
            </p>
            <p className="text-xs mt-1">{t(p.eraRuleNote)}</p>
            <table className="dossier-table w-full text-left border-collapse text-xs mt-1.5">
              <tbody>
                {p.sliders.map((s) => (
                  <tr key={s.sliderName} className="border-b border-slate-100 align-top">
                    <td className="py-1 pr-3 font-medium text-slate-900">{s.sliderName}</td>
                    <td className="py-1 pr-3 font-mono font-semibold whitespace-nowrap">
                      {s.value}
                      {s.deltaNote ? <span className="ml-1.5 text-red-700 font-medium">({t(s.deltaNote)})</span> : null}
                    </td>
                    <td className="py-1 text-slate-700">{t(s.effect)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );
      })}

      {/* 03 */}
      <H2 num="03">{t('Player Retirements Workflow (Real-life & Manual)')}</H2>
      <ol className="list-decimal pl-5 space-y-1.5 text-xs">
        <li>
          <strong>{t('Follow Real-Life Departures')}.</strong> <Rich text={t(g.retireStep1)} />
        </li>
        <li>
          <strong>{t('Force or Delay CPU Retirements')}.</strong> <Rich text={t(g.retireStep2)} />
        </li>
        <li>
          <strong>{t('Retire or Restore Any Player')}.</strong>{' '}
          <Rich text={t('In **Rosters > Live Simulated > Team Detail**, click **Retire** next to any player (including custom additions) to retire them immediately. Click **Restore** in the team’s **Retired From** list—or **Undo** in the Log—for comebacks.')} />
        </li>
      </ol>
      <ul className="mt-2 space-y-1 text-xs">
        <li>
          <strong>{t('Locked Starting Baseline:')}</strong>{' '}
          <Rich text={t('Retiring players only updates your **Live Simulated** rosters; your **2K Start ({start})** baseline remains untouched.', { start: ERA.startLabel })} />
        </li>
        <li>
          <strong>{t(g.extraNote.label)}</strong> {t(g.extraNote.body)}
        </li>
      </ul>

      {/* 04 */}
      <H2 num="04">{t('Season-by-Season Trade & Retirement Roadmap')}</H2>
      <div className="space-y-3 text-xs">
        {SEASONS.map((season) => {
          const trades = HISTORICAL_TRADES.filter((tr) => tr.season === season.id && isMoveShown(tr.id, showAllMoves));
          const blockbusters = trades.filter((tr) => tr.significance === 'Blockbuster');
          const keyRet = HISTORICAL_RETIREMENTS.filter(
            (r) => r.season === season.id && (r.tier === 'Legend' || r.tier === 'All-Star')
          );
          return (
            <section key={season.id} className="dossier-season">
              <div className="font-display font-bold text-slate-900">
                {seasonLabel(season.id)}{' '}
                <span className="font-mono font-normal text-slate-500">· {t('{n} trades', { n: trades.length })}</span>
              </div>
              <p>{eraNote(season.id)}</p>
              {blockbusters.length > 0 && (
                <p className="text-slate-600">
                  <strong>{t('Marquee deals:')}</strong> {blockbusters.map((b) => tradeTitle(b.title)).join(' · ')}
                </p>
              )}
              {keyRet.length > 0 && (
                <p className="text-slate-600">
                  <strong>{t('Key retirements:')}</strong>{' '}
                  {keyRet.map((r) => PLAYER_MAP[r.playerId]?.name ?? r.playerId).join(' · ')}
                </p>
              )}
            </section>
          );
        })}
      </div>
    </article>
  );
}

/**
 * Renders the dossier into a print-only layer and opens the browser's
 * print dialog (Print / Save as PDF). Dark mode is switched off while printing.
 */
export function usePrintDossier() {
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (!printing) return;
    const html = document.documentElement;
    const wasDark = html.classList.contains('dark');
    html.classList.remove('dark');
    html.classList.add('printing');
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    const timer = window.setTimeout(() => {
      window.print();
      // Some mobile browsers never fire afterprint.
      window.setTimeout(done, 500);
    }, 150);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', done);
      html.classList.remove('printing');
      if (wasDark) html.classList.add('dark');
    };
  }, [printing]);

  const portal = printing
    ? createPortal(
        <div className="print-root">
          <DossierDocument />
        </div>,
        document.body
      )
    : null;

  return { print: () => setPrinting(true), portal };
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export function DossierModal({ open, onClose, onPrint }: { open: boolean; onClose: () => void; onPrint: () => void }) {
  const { t } = usePrefs();
  const docRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(id);
  }, [copied]);

  if (!open) return null;

  const handleCopy = async () => {
    const text = docRef.current?.innerText ?? '';
    if (await copyToClipboard(text)) setCopied(true);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center bg-slate-900/60 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t('Printable Dossier')}
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-4xl sm:rounded-xl shadow-xl flex flex-col max-h-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-200">
          <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
            {t('Printable Dossier')}
          </h2>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 sm:min-h-9 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copied ? t('Copied!') : t('Copy Text')}</span>
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-10 sm:min-h-9 rounded-md bg-red-700 hover:bg-red-800 text-xs font-semibold text-white cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('Print / Save PDF')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('Close')}
              className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        {copied && (
          <div className="sm:hidden px-4 py-1.5 text-xs text-emerald-700 bg-emerald-50">{t('Copied!')}</div>
        )}
        <div ref={docRef} className="overflow-y-auto px-4 sm:px-8 py-5">
          <DossierDocument />
        </div>
      </div>
    </div>,
    document.body
  );
}
