import { CalendarRange, Database, FileText, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ERA, SEASON_SLIDER_PROFILES } from '../data/era';
import { automationSettings, eraControlSettings, GAME_SPEED_TIP, SettingRow } from '../data/eraSetup';
import { usePrefs } from '../i18n/PreferencesContext';
import { Rich } from '../i18n/Rich';
import { LeagueLedgerState, SeasonId } from '../types/nba';
import { useSetupTicks } from '../utils/setupTicks';
import { EraArt, ERA_COLORS } from './EraArt';
import { DossierModal, usePrintDossier } from './EraDossier';
import { Notes, Numbers, SeasonChips, SetupHero, SetupProgress, SetupSection, SliderRows, Steps, TickRow, TickRows } from './SetupArt';

interface TimelineViewProps {
  state: LeagueLedgerState;
  onOpenHistory: () => void;
  onOpenData: () => void;
}

const TABS = ['Settings', 'Sliders', 'Retirements'] as const;
type Tab = (typeof TABS)[number];

/** «MANUAL (Crucial)» → «MANUAL»: the reason says the rest. */
const short = (value: string) => value.replace(/ \(.*\)$/, '');
const toneOf = (r: SettingRow): TickRow['tone'] => (/^OFF/.test(r.value) ? 'off' : /^ON/.test(r.value) ? 'on' : r.tone);

/** «Era Setup»: what to put in the 2K for this era, to tick off as you go, the sliders of each season and the retirements. */
export function TimelineView({ state, onOpenHistory, onOpenData }: TimelineViewProps) {
  const { t } = usePrefs();
  const [tab, setTab] = useState<Tab>('Settings');
  const [dossierOpen, setDossierOpen] = useState(false);
  const { print, portal: printPortal } = usePrintDossier();

  return (
    <div className="cf">
      <DossierModal open={dossierOpen} onClose={() => setDossierOpen(false)} onPrint={print} />
      {printPortal}
      <SetupHero {...ERA_COLORS[ERA.id]} art={<EraArt id={ERA.id} />} kicker={t('Set up your 2K')} title={t(ERA.name)} range={ERA.range} />

      <div className="ui-tabs" role="tablist" aria-label={t('Era Setup')}>
        {TABS.map((x) => (
          <button key={x} type="button" role="tab" aria-selected={tab === x} onClick={() => setTab(x)}>
            {t(x)}
          </button>
        ))}
      </div>

      {tab === 'Settings' && <LeagueTab />}
      {tab === 'Sliders' && <SlidersTab season={state.activeSeason} />}
      {tab === 'Retirements' && <RetirementsTab />}

      <div className="cf-two four">
        <button type="button" className="cf-btn" onClick={() => setDossierOpen(true)}>
          <FileText size={19} aria-hidden="true" /> {t('Printable Dossier')}
        </button>
        <button type="button" className="cf-btn" onClick={print}>
          <Printer size={19} aria-hidden="true" /> {t('Export PDF')}
        </button>
        <button type="button" className="cf-btn" onClick={onOpenData}>
          <Database size={19} aria-hidden="true" /> {t('Data and league')}
        </button>
        <button type="button" className="cf-btn" onClick={onOpenHistory}>
          <CalendarRange size={19} aria-hidden="true" /> {t('Seasons')}
        </button>
      </div>
    </div>
  );
}

function LeagueTab() {
  const { t } = usePrefs();
  const [ticks, toggle] = useSetupTicks(ERA.id);
  const g = ERA.guide;
  const rows = (list: (SettingRow & { whyVars?: Record<string, string> })[], path?: string): TickRow[] =>
    list.map((r) => ({
      id: r.setting,
      name: r.setting,
      value: short(t(r.value)),
      tone: toneOf(r),
      path: `MyNBA Settings > ${path ?? r.menu}`,
      why: <Rich text={t(r.why, r.whyVars)} />,
    }));
  const control = rows(eraControlSettings());
  const automation = rows(automationSettings(), 'Team Automation');
  const all = [...control, ...automation];
  const done = all.filter((r) => ticks.has(r.id)).length;
  const list = { ticks, onTick: toggle, whyLabel: (name: string) => t('Why: {name}', { name }) };
  return (
    <>
      <SetupProgress count={done} of={all.length} title={t('{n} of {total}', { n: done, total: all.length })} text={t('settings in your 2K')} />
      <div className="cf-cols cf">
        <SetupSection title={t('Trades and league')}>
          <TickRows rows={control} {...list} />
        </SetupSection>
        <SetupSection title={t('Automation')}>
          <TickRows rows={automation} {...list} />
        </SetupSection>
      </div>
      <SetupSection title={t('How to start')}>
        <Steps
          items={[
            { title: t(g.step1Title), body: <Rich text={t(g.step1Body)} /> },
            {
              title: t('Enable Trade Override & Approval'),
              body: <Rich text={t('In **MyNBA Settings > Trade**, turn **Trade Override ON** and **Trade Approval ON** (or turn CPU Trades OFF). This stops AI teams from making random swaps while letting you force exact real-life trades.')} />,
            },
            {
              title: t('Follow Trades & Deadlines'),
              body: <Rich text={t('As you sim to each date or trade deadline, check the **Trades** tab. Choose **Mark Executed** for historical accuracy, **Skip** for alternate timelines, or **Edit & Apply** if draft classes shifted.')} />,
            },
          ]}
        />
      </SetupSection>
      <SetupSection title={t('Rosters and draft')}>
        <Steps items={g.partBSteps.map((s) => ({ title: t(s.title), body: <Rich text={t(s.body)} /> }))} />
      </SetupSection>
      <SetupSection title={t('Good to know')}>
        <Notes items={g.resources.map((r) => ({ title: bare(t(r.label)), body: <Rich text={t(r.body)} /> }))} />
      </SetupSection>
    </>
  );
}

const bare = (label: string) => label.replace(/:$/, '');

function SlidersTab({ season }: { season: SeasonId }) {
  const { t, seasonLabel } = usePrefs();
  const [picked, setPicked] = useState<SeasonId>(season);
  useEffect(() => setPicked(season), [season]);
  const p = SEASON_SLIDER_PROFILES.find((x) => x.seasonId === picked) ?? SEASON_SLIDER_PROFILES[0];
  const b = p.nbaBenchmarks;
  return (
    <>
      <SeasonChips
        items={SEASON_SLIDER_PROFILES.map((x) => ({ id: x.seasonId, label: x.shortLabel }))}
        value={p.seasonId}
        now={season}
        label={t('Select season slider preset')}
        onPick={(id) => setPicked(id as SeasonId)}
      />
      <SetupSection title="Sliders" note={seasonLabel(p.seasonId)}>
        <SliderRows
          key={p.seasonId}
          rows={p.sliders.map((s) => ({
            name: s.sliderName,
            value: s.value,
            line: [t(s.category), s.deltaNote && t(s.deltaNote)].filter(Boolean).join(' · '),
            why: t(s.effect),
          }))}
        />
      </SetupSection>
      <SetupSection title={t('The NBA that season')} note={seasonLabel(p.seasonId)}>
        <Numbers
          items={[
            { label: t('3PA / Game'), value: b.threePa },
            { label: t('NBA Avg PPG'), value: b.ppg },
            { label: t('League Pace'), value: b.pace },
            { label: t('League 3P%'), value: b.threePct },
            { label: t('FTA / Game'), value: b.fta },
            { label: t('2K Game Speed'), value: b.gameSpeed.replace(' / 100', '') },
          ]}
        />
        <p className="cf-why">{t(p.eraRuleNote)}</p>
      </SetupSection>
      <SetupSection title={t('Good to know')}>
        <Notes
          items={[
            { title: bare(t('Game Speed Pro Tip (42–45 Setting):')), body: <Rich text={t(GAME_SPEED_TIP)} /> },
            {
              title: bare(t('Quarter Length & Normalization:')),
              body: <Rich text={t('Use **12-Min Sim & Played Quarters** (Normalization OFF), or enable **Normalize Played to Sim Minutes** if you play shorter 6–8 min games.')} />,
            },
            { title: bare(t('Key Era Turning Points:')), body: <Rich text={t(ERA.guide.turningPoints)} /> },
          ]}
        />
      </SetupSection>
    </>
  );
}

function RetirementsTab() {
  const { t } = usePrefs();
  const g = ERA.guide;
  return (
    <>
      <SetupSection title={t('Retirements')}>
        <Steps
          items={[
            { title: t('Follow Real-Life Departures'), body: <Rich text={t(g.retireStep1)} /> },
            { title: t('Force or Delay CPU Retirements'), body: <Rich text={t(g.retireStep2)} /> },
            {
              title: t('Retire or Restore Any Player'),
              body: <Rich text={t('In **Rosters > Live Simulated > Team Detail**, click **Retire** next to any player (including custom additions) to retire them immediately. Click **Restore** in the team’s **Retired From** list—or **Undo** in the Log—for comebacks.')} />,
            },
          ]}
        />
      </SetupSection>
      <SetupSection title={t('Good to know')}>
        <Notes
          items={[
            {
              title: bare(t('Locked Starting Baseline:')),
              body: <Rich text={t('Retiring players only updates your **Live Simulated** rosters; your **2K Start ({start})** baseline remains untouched.', { start: ERA.startLabel })} />,
            },
            { title: bare(t(g.extraNote.label)), body: t(g.extraNote.body) },
          ]}
        />
      </SetupSection>
    </>
  );
}
