import { HistoricalRetirement, HistoricalSigning, HistoricalTrade, Player, SeasonId, Team } from '../types/nba';
import { SEASON_SLIDER_PROFILES as JORDAN_SLIDERS, SeasonSliderProfile } from './gameplaySliders';
import { HISTORICAL_RETIREMENTS as JORDAN_RETIREMENTS } from './historicalRetirements';
import { HISTORICAL_TRADES as JORDAN_TRADES } from './historicalTrades';
import { KOBE_SLIDER_PROFILES } from './kobe/gameplaySliders';
import { KOBE_RETIREMENTS } from './kobe/historicalRetirements';
import { JORDAN_SIGNINGS } from './historicalSigningsJordan';
import { KOBE_SIGNINGS } from './kobe/historicalSignings';
import { KOBE_TRADES } from './kobe/historicalTrades';
import { KOBE_PLAYER_MAP, KOBE_PLAYERS_DATABASE } from './kobe/rosters2003';
import { KOBE_SEASONS, KOBE_TEAM_MAP, KOBE_TEAMS } from './kobe/teams2003';
import { MAGIC_SLIDER_PROFILES } from './magic/gameplaySliders';
import { MAGIC_RETIREMENTS } from './magic/historicalRetirements';
import { MAGIC_SIGNINGS } from './magic/historicalSignings';
import { MAGIC_TRADES } from './magic/historicalTrades';
import { MAGIC_PLAYER_MAP, MAGIC_PLAYERS_DATABASE } from './magic/rosters1983';
import { MAGIC_SEASONS, MAGIC_TEAM_MAP, MAGIC_TEAMS } from './magic/teams1983';
import { PLAYERS_DATABASE as JORDAN_BASE_PLAYERS } from './rosters1992';
import { JORDAN_EXTRA_PLAYERS, JORDAN_PLAYER_FIXES } from './jordan/extraPlayers';
import { JORDAN_EXTRA_TRADES } from './jordan/extraTrades';
import { JORDAN_EXTRA_SIGNINGS } from './jordan/extraSignings';
import { JORDAN_EXTRA_RETIREMENTS } from './jordan/extraRetirements';
import { LEBRON_SLIDER_PROFILES } from './lebron/gameplaySliders';
import { LEBRON_RETIREMENTS } from './lebron/historicalRetirements';
import { LEBRON_SIGNINGS } from './lebron/historicalSignings';
import { LEBRON_TRADES } from './lebron/historicalTrades';
import { LEBRON_PLAYERS_DATABASE } from './lebron/rosters2010';
import { LEBRON_LATER_PLAYERS } from './lebron/laterPlayers';
import { LEBRON_LATER_TRADES } from './lebron/laterTrades';
import { LEBRON_LATER_SIGNINGS } from './lebron/laterSignings';
import { LEBRON_LATER_RETIREMENTS } from './lebron/laterRetirements';
import { LEBRON_SEASONS, LEBRON_TEAM_MAP, LEBRON_TEAMS } from './lebron/teams2010';
import { MODERN_SLIDER_PROFILES } from './modern/gameplaySliders';
import { STEPH_SLIDER_PROFILES } from './steph/gameplaySliders';
import { STEPH_PLAYERS_DATABASE } from './steph/rosters2016';
import { STEPH_LATER_PLAYERS, STEPH_STARTERS } from './steph/laterPlayers';
import { STEPH_LATER_TRADES } from './steph/laterTrades';
import { STEPH_LATER_SIGNINGS } from './steph/laterSignings';
import { STEPH_LATER_RETIREMENTS } from './steph/laterRetirements';
import { STEPH_SEASONS } from './steph/teams2016';
import { MODERN_RETIREMENTS, MODERN_SIGNINGS, MODERN_TRADES } from './modern/moves';
import { MODERN_PLAYER_MAP, MODERN_PLAYERS_DATABASE } from './modern/rosters2026';
import { MODERN_SEASONS, MODERN_TEAM_MAP, MODERN_TEAMS } from './modern/teams2026';
import { SEASONS as JORDAN_SEASONS, TEAM_MAP as JORDAN_TEAM_MAP, TEAMS_1992 } from './teams1992';
import { fillJerseys } from './jerseys';

export type EraId = 'magic' | 'jordan' | 'kobe' | 'lebron' | 'steph' | 'modern';

export type SeasonMeta = { id: SeasonId; label: string; shortLabel: string; eraNote: string };

/**
 * Everything that changes from one era to another. All text is the English source;
 * components pass it through t() so the Spanish dictionary translates it.
 */
export interface EraMeta {
  id: EraId;
  name: string; // "Jordan Era"
  range: string; // "1991–2002"
  startSeason: SeasonId;
  startLabel: string; // "1991–92"
  endLabel: string; // "2001–02"
  storageKey: string;
  legacyStorageKeys: string[];
  /** Seasons whose trades/retirements are already researched. Others show "in preparation". */
  readySeasons: SeasonId[] | 'all';
  /** Seasons whose free-agent signings are already researched. */
  signingsReadySeasons: SeasonId[] | 'all';
  rosters: {
    kicker: string;
    title: string;
    blurb: string;
    defaultRole: string;
  };
  guide: {
    step1Label: string;
    step1Title: string;
    step1Body: string;
    teamControlValue: string;
    rulesWhy: string;
    partBTitle: string;
    partBRange: string;
    partBSteps: { label: string; title: string; body: string }[];
    resources: { label: string; body: string }[];
    turningPoints: string;
    retireStep1: string;
    retireStep2: string;
    extraNote: { label: string; body: string };
    /** Coaches protected by keeping Staff Hiring & Firing on MANUAL. */
    coaches: string;
    relocationWhy: string;
  };
}

export interface EraDataset {
  meta: EraMeta;
  seasons: SeasonMeta[];
  teams: Team[];
  teamMap: Record<string, Team>;
  players: Player[];
  playerMap: Record<string, Player>;
  trades: HistoricalTrade[];
  retirements: HistoricalRetirement[];
  signings: HistoricalSigning[];
  sliders: SeasonSliderProfile[];
}

const MAGIC: EraDataset = {
  meta: {
    id: 'magic',
    name: 'Magic vs. Bird Era',
    range: '1983–1991',
    startSeason: '1983-84',
    startLabel: '1983–84',
    endLabel: '1990–91',
    storageKey: 'magic-era-trade-ledger-v1',
    legacyStorageKeys: [],
    // Trades, retirements and signings are researched season by season
    readySeasons: 'all',
    signingsReadySeasons: 'all',
    rosters: {
      kicker: 'NBA 2K Magic vs. Bird Era Start · Official 1983–84 Rosters (23 Teams)',
      title: '2K Magic vs. Bird Era Starting Rosters',
      blurb:
        'All 23 teams on Opening Night 1983 (Oct 28): Moses Malone’s champion 76ers, Magic and Kareem in Los Angeles, Bird’s Celtics, rookie Ralph Sampson in Houston and the San Diego Clippers and Kansas City Kings. Locked as your starting baseline.',
      defaultRole: '1983–84 Opening Night Roster',
    },
    guide: {
      step1Label: 'Step 1 · Load the 1983–84 Magic vs. Bird Era',
      step1Title: 'Start From the Official Era Rosters',
      step1Body:
        'Start a MyNBA Eras save in the Magic vs. Bird Era (Opening Night Oct 28, 1983) with the official 2K rosters and leave them unedited. Select all 23 teams so you act as league commissioner.',
      teamControlValue: 'All 23–27 Teams',
      rulesWhy:
        'Control the Clippers (1984) and Kings (1985) moves and the 1988–89 expansion (Charlotte, Miami, Orlando, Minnesota) manually instead of random CPU votes.',
      partBTitle: 'B. Draft Classes & Expansion Workflow',
      partBRange: '1983–84 Base · 1984–1990 Drafts',
      partBSteps: [
        {
          label: 'Step 1 · Draft Classes',
          title: 'Keep the Real Rookies Coming',
          body: 'If your Era save uses fictional draft classes, load real 1984–1990 classes from **2K Share** via **Scouting > Load Draft Class** so Olajuwon, Jordan, Barkley, Stockton, Ewing, Malone and Robinson arrive on schedule.',
        },
        {
          label: 'Step 2 · 1988 & 1989 Expansion Drafts',
          title: 'Build Charlotte, Miami, Orlando and Minnesota',
          body: 'Run the **Expansion Draft** for Charlotte and Miami (1988) and for Orlando and Minnesota (1989), picking the real veterans when you can.',
        },
        {
          label: 'Step 3 · Draft-Night Swaps',
          title: 'Handle Lottery Shifts With Edit & Apply',
          body: 'The first lottery is in 1985 (Ewing to New York). If MyNBA lottery odds send a prospect to a different franchise, use **Edit & Apply** on the trade card to match your save.',
        },
      ],
      resources: [
        {
          label: 'Starting Rosters:',
          body: 'Official NBA 2K Magic vs. Bird Era rosters (MyNBA Eras). Install the latest 2K roster update before creating your save.',
        },
        {
          label: 'Complete era:',
          body: 'All eight seasons (1983–84 to 1990–91) are ready: Opening Night rosters, trades, signings, retirements and the real-NBA comparison.',
        },
      ],
      turningPoints:
        'Keep the three-pointer almost unused in `1983–86` (2–3 attempts a game) and raise it slowly toward `1990–91` (about 7); pace stays above 100 possessions through the mid-80s.',
      retireStep1:
        'Open the **Retirements** tab each season to see who retired in real life (Julius Erving, Kareem, Gervin). After checking MyNBA’s offseason **League History / Retirements**, click **Mark Retired**—or **Skip** to keep them active.',
      retireStep2:
        'If a star refuses to retire in MyNBA, edit their **Roster > Edit Player > Vitals** age before the offseason so CPU retires them, or release them to Free Agency with a 0-minute rotation.',
      extraNote: {
        label: 'Two-Letter Franchises:',
        body: 'The Clippers start in San Diego and the Kings in Kansas City: in the app they keep the LAC and SAC ids, and the crest shows SDC and KC until they move.',
      },
      coaches: 'Pat Riley, K.C. Jones, Chuck Daly',
      relocationWhy:
        'Lets you decide when (or whether) the Clippers move to Los Angeles in 1984 and the Kings to Sacramento in 1985, and keeps classic franchises from moving.',
    },
  },
  seasons: MAGIC_SEASONS,
  teams: MAGIC_TEAMS,
  teamMap: MAGIC_TEAM_MAP,
  players: MAGIC_PLAYERS_DATABASE,
  playerMap: MAGIC_PLAYER_MAP,
  trades: MAGIC_TRADES,
  retirements: MAGIC_RETIREMENTS,
  signings: MAGIC_SIGNINGS,
  sliders: MAGIC_SLIDER_PROFILES,
};

const byDate = <T extends { date: string }>(a: T, b: T) => a.date.localeCompare(b.date);
const JORDAN_PLAYERS: Player[] = [
  ...JORDAN_BASE_PLAYERS.map((p) => (JORDAN_PLAYER_FIXES[p.id] ? { ...p, ...JORDAN_PLAYER_FIXES[p.id] } : p)),
  ...JORDAN_EXTRA_PLAYERS,
];
const JORDAN_PLAYER_MAP: Record<string, Player> = Object.fromEntries(JORDAN_PLAYERS.map((p) => [p.id, p]));

const JORDAN: EraDataset = {
  meta: {
    id: 'jordan',
    name: 'Jordan Era',
    range: '1991–2002',
    startSeason: '1991-92',
    startLabel: '1991–92',
    endLabel: '2001–02',
    storageKey: 'jordan-era-trade-ledger-v3',
    legacyStorageKeys: ['jordan-era-trade-ledger-v2', 'jordan-era-trade-ledger-v1'],
    readySeasons: 'all',
    signingsReadySeasons: 'all',
    rosters: {
      kicker: 'NBA 2K Custom 1991–92 Start · Full Stars Included (27 Teams)',
      title: '2K Jordan Era Starting Rosters',
      blurb:
        'All 27 teams with Barkley on Philadelphia, Reggie Miller on Indiana, Bird on Boston, and Magic on Los Angeles. Locked as your starting baseline.',
      defaultRole: '1991–92 Custom Starting Roster',
    },
    guide: {
      step1Label: 'Step 1 · Load 1991–92 Roster',
      step1Title: 'Start Clean With All Stars Included',
      step1Body:
        'Load DeEMoE420’s **’91-92 UPDATED** custom roster (primary recommendation, with Charles Barkley on Philadelphia, Reggie Miller on Indiana, Bird on Boston, and Magic on Los Angeles) at save creation and leave it unedited. Select all 27 teams so you act as league commissioner with total override authority.',
      teamControlValue: 'All 27–29 Teams',
      rulesWhy:
        'Control the 1995 expansion (Raptors/Grizzlies) and the 3PT arc line shifts (1994–97 22 ft arc), plus 2001–02 zone defense, manually instead of random CPU votes.',
      partBTitle: 'B. Custom Rosters & Draft Class Workflow (Huffs Hoops & 2K Share)',
      partBRange: '1991–92 Base · 1992–2001 Drafts',
      partBSteps: [
        {
          label: 'Step 1 · Base vs. Drafts',
          title: 'Load 1991–92 Once, Drafts Yearly',
          body: 'Load DeEMoE420’s **’91-92 UPDATED** roster only at save creation (**User-Created Rosters**). Each following season, load **Huffs Hoops** or **TrillysRosters** 1992, 1993, 1994+ draft classes via **Scouting > Load Draft Class** so real rookies replace generic filler players.',
        },
        {
          label: 'Step 2 · Draft-Night Swaps',
          title: 'Handle Lottery Shifts With Edit & Apply',
          body: 'On draft night, execute marquee rookie swaps (Webber/Penny, Kobe/Divac, Dirk, Vince) using **Trade Override ON**. If MyNBA lottery odds send a prospect to a different franchise, use **Edit & Apply** on that trade card to match your save.',
        },
        {
          label: 'Step 3 · Deep Bench & Stashes',
          title: 'Sync Extra Custom Prospects',
          body: 'Because Huffs Hoops includes second-rounders, international stashes, and undrafted prospects, open any team’s **Team Detail** roster view and click **Add Custom Player** whenever you need an extra player tracked in manual deals.',
        },
      ],
      resources: [
        {
          label: 'Recommended 1991–92 Starting Rosters:',
          body: '**DeEMoE420 (’91-92 UPDATED) — primary recommendation** · MJWizards / `jd@os` (full CAPs for Barkley & Reggie Miller) · Attention to Detail (ATD simulation sliders & tendencies) · NLSC Forums / Stildo33 (PC cyberface packs) · Player DNA individual imports.',
        },
        {
          label: 'Recommended 1992–2001 Draft Classes:',
          body: 'Huffs Hoops (1992, 1993, 1994+ deep historical classes with filler removed) · TrillyDaGoat / `TrillysRosters` (70+ real prospects per draft year).',
        },
      ],
      turningPoints:
        'Raise 3PT Attempts sharply for `1994–97` (22 ft arc), drop back in `1997–98`, slow speed in `1998–99`, and boost Help/Zone in `2001–02`.',
      retireStep1:
        'Open the **Retirements** tab each season to see who retired in real life (Bird, Magic, Jordan, Isiah, Drexler, Barkley, Ewing). After checking MyNBA’s offseason **League History / Retirements**, click **Mark Retired**—or **Skip** to keep them active.',
      retireStep2:
        'If a veteran refuses to retire in MyNBA, edit their **Roster > Edit Player > Vitals** age before the offseason, or release them to Free Agency with a 0-minute rotation. For temporary exits (Jordan 1993 & 1999, Magic 1991 & 1996), use **Release** in Team Detail to stash them in the free-agent pool during their absence and sign them back when they return.',
      extraNote: {
        label: 'Multi-Retirement Stars:',
        body: 'Jordan (1993 & 1999) and Magic (1991 & 1996) are listed at each historical exit so you can simulate their absences and restore them for their comebacks.',
      },
      coaches: 'Phil Jackson, Pat Riley, Chuck Daly',
      relocationWhy: 'Prevents classic franchises (Bulls, Celtics, Lakers) from moving or changing uniforms.',
    },
  },
  seasons: JORDAN_SEASONS,
  teams: TEAMS_1992,
  teamMap: JORDAN_TEAM_MAP,
  players: JORDAN_PLAYERS,
  playerMap: JORDAN_PLAYER_MAP,
  trades: [...JORDAN_TRADES, ...JORDAN_EXTRA_TRADES].sort(byDate),
  retirements: [...JORDAN_RETIREMENTS, ...JORDAN_EXTRA_RETIREMENTS].sort(byDate),
  signings: [...JORDAN_SIGNINGS, ...JORDAN_EXTRA_SIGNINGS].sort(byDate),
  sliders: JORDAN_SLIDERS,
};

const KOBE: EraDataset = {
  meta: {
    id: 'kobe',
    name: 'Kobe Era',
    range: '2002–2010',
    startSeason: '2002-03',
    startLabel: '2002–03',
    endLabel: '2009–10',
    storageKey: 'kobe-era-trade-ledger-v1',
    legacyStorageKeys: [],
    readySeasons: 'all',
    signingsReadySeasons: 'all',
    rosters: {
      kicker: 'NBA 2K Kobe Era Start · Official 2002–03 Rosters (29 Teams)',
      title: '2K Kobe Era Starting Rosters',
      blurb:
        'All 29 teams on Opening Night 2002 (Oct 29): the three-peat Lakers, Michael Jordan in Washington, rookie Yao Ming in Houston and Gary Payton in Seattle. Locked as your starting baseline.',
      defaultRole: '2002–03 Opening Night Roster',
    },
    guide: {
      step1Label: 'Step 1 · Load the 2002–03 Kobe Era',
      step1Title: 'Start From the Official Era Rosters',
      step1Body:
        'Start a MyNBA Eras save in the Kobe Era (Opening Night Oct 29, 2002) with the official 2K rosters and leave them unedited. Select all 29 teams so you act as league commissioner.',
      teamControlValue: 'All 29–30 Teams',
      rulesWhy:
        'Control the 2004 Charlotte Bobcats expansion and rule changes (2004–05 hand-check crackdown) manually instead of random CPU votes.',
      partBTitle: 'B. Draft Classes & Expansion Workflow',
      partBRange: '2002–03 Base · 2003–2009 Drafts',
      partBSteps: [
        {
          label: 'Step 1 · Draft Classes',
          title: 'Keep the Real Rookies Coming',
          body: 'If your Era save uses fictional draft classes, load real 2003–2009 classes from **2K Share** via **Scouting > Load Draft Class** so LeBron, Carmelo, Howard, Paul, Durant and Rose arrive on schedule.',
        },
        {
          label: 'Step 2 · 2004 Expansion Draft',
          title: 'Build the Charlotte Bobcats',
          body: 'Before the 2004 Draft, run the **Expansion Draft** for Charlotte. Then execute the Bobcats expansion card in the **Trades** tab, or use **Edit & Apply** to match the players you picked.',
        },
        {
          label: 'Step 3 · Draft-Night Swaps',
          title: 'Handle Lottery Shifts With Edit & Apply',
          body: 'Execute draft-night deals (Jamison for Devin Harris, Luol Deng, Jameer Nelson) using **Trade Override ON**. If the lottery sends a prospect elsewhere, use **Edit & Apply** on that trade card to match your save.',
        },
      ],
      resources: [
        {
          label: 'Starting Rosters:',
          body: 'Official NBA 2K Kobe Era rosters (MyNBA Eras). Install the latest 2K roster update before creating your save.',
        },
        {
          label: 'Free Agency:',
          body: 'Big free-agent moves (Nash to Phoenix, Boozer to Utah) are not trades: let MyNBA free agency play out, or sign them yourself from the free-agent pool.',
        },
      ],
      turningPoints:
        'Keep speed and scoring low in `2002–04`, cut hand-check contact in `2004–05`, and raise pace and 3PT volume step by step toward `2009–10`.',
      retireStep1:
        'Open the **Retirements** tab each season to see who retired in real life (Jordan, Stockton, Robinson, Pippen, Malone, Reggie Miller). After checking MyNBA’s offseason **League History / Retirements**, click **Mark Retired**—or **Skip** to keep them active.',
      retireStep2:
        'If a star refuses to retire in MyNBA, edit their **Roster > Edit Player > Vitals** age before the offseason so CPU retires them, or release them to Free Agency with a 0-minute rotation.',
      extraNote: {
        label: 'Unsigned Veterans:',
        body: 'Some legends (Karl Malone, Mark Jackson) simply never signed again: leave them in free agency or mark them retired before the next season.',
      },
      coaches: 'Phil Jackson, Gregg Popovich, Larry Brown',
      relocationWhy:
        'Prevents classic franchises from moving or rebranding, and lets you decide when (or whether) Seattle becomes Oklahoma City in 2008.',
    },
  },
  seasons: KOBE_SEASONS,
  teams: KOBE_TEAMS,
  teamMap: KOBE_TEAM_MAP,
  players: KOBE_PLAYERS_DATABASE,
  playerMap: KOBE_PLAYER_MAP,
  trades: KOBE_TRADES,
  retirements: KOBE_RETIREMENTS,
  signings: KOBE_SIGNINGS,
  sliders: KOBE_SLIDER_PROFILES,
};

const LEBRON_PLAYERS: Player[] = [...LEBRON_PLAYERS_DATABASE, ...LEBRON_LATER_PLAYERS];
const LEBRON_PLAYER_MAP: Record<string, Player> = Object.fromEntries(LEBRON_PLAYERS.map((p) => [p.id, p]));

const LEBRON: EraDataset = {
  meta: {
    id: 'lebron',
    name: 'LeBron Era',
    range: '2010–2016',
    startSeason: '2010-11',
    startLabel: '2010–11',
    endLabel: '2015–16',
    storageKey: 'lebron-era-trade-ledger-v1',
    legacyStorageKeys: [],
    readySeasons: 'all',
    signingsReadySeasons: 'all',
    rosters: {
      kicker: 'NBA 2K LeBron Era Start · Opening Night 2010–11 Rosters (30 Teams)',
      title: '2K LeBron Era Starting Rosters',
      blurb:
        'All 30 teams on Opening Night 2010 (Oct 26): LeBron, Wade and Bosh together in Miami, the two-time champion Lakers, Amar’e Stoudemire in New York, Carmelo still in Denver and Deron Williams in Utah, plus rookies John Wall and Blake Griffin. Locked as your starting baseline.',
      defaultRole: '2010–11 Opening Night Roster',
    },
    guide: {
      step1Label: 'Step 1 · Load the 2010–11 LeBron Era',
      step1Title: 'Start From the Official Era Rosters',
      step1Body:
        'Start a MyNBA Eras save in the LeBron Era (Opening Night Oct 26, 2010) with the official 2K rosters and leave them unedited. Select all 30 teams so you act as league commissioner.',
      teamControlValue: 'All 30 Teams',
      rulesWhy:
        'Keeps the league at 30 teams with no random CPU expansions or moves. The real ones (New Jersey → Brooklyn in 2012, Hornets → Pelicans in 2013, Bobcats → Hornets in 2014) happen on their own and the app follows them.',
      partBTitle: 'B. Draft Classes & Deadline Workflow',
      partBRange: '2010–11 Base · 2011–2016',
      partBSteps: [
        {
          label: 'Step 1 · Trade Deadline',
          title: 'Carmelo, Deron and Perkins Week',
          body: 'Almost every big move of 2010–11 happens between Feb 22 and Feb 24, 2011. Set the Agenda to that week and run the **Trades** cards with **Trade Override ON** before the deadline passes in your save.',
        },
        {
          label: 'Step 2 · 2011 Lockout',
          title: 'Free Agency Opens on Dec 9, 2011',
          body: 'In real life the 2011 offseason froze until December: Chris Paul’s trade to the Clippers, Tyson Chandler to New York and the amnesty waivers all happen between Dec 9 and Christmas Day. MyNBA plays a normal summer, so run those cards before your 2011–12 opener.',
        },
        {
          label: 'Step 3 · Big Summers',
          title: '2012, 2013 and 2014 Reshape the League',
          body: 'Nash and Howard to the Lakers and Harden to Houston (2012), Pierce and Garnett to Brooklyn and Dwight to Houston (2013), LeBron back to Cleveland and Kevin Love (2014): keep **Trade Override ON** all offseason and follow the **Trades** and **Signings** tabs day by day.',
        },
        {
          label: 'Step 4 · Draft Classes',
          title: 'Keep the Real Rookies Coming',
          body: 'If your Era save uses fictional draft classes, load each real class from **2K Share** via **Scouting > Load Draft Class** so Kyrie Irving, Anthony Davis, Giannis Antetokounmpo, Joel Embiid and Karl-Anthony Towns arrive on schedule.',
        },
      ],
      resources: [
        {
          label: 'Starting Rosters:',
          body: 'Official NBA 2K LeBron Era rosters (MyNBA Eras). Install the latest 2K roster update before creating your save.',
        },
        {
          label: 'Six Seasons:',
          body: 'From Opening Night 2010 to the end of 2015–16: every trade, signing and retirement that changed a real roster, with the real schedule of 2010–11. The app follows the real team moves: Brooklyn Nets from 2012–13, New Orleans Pelicans from 2013–14 and Charlotte Hornets from 2014–15.',
        },
      ],
      turningPoints:
        'Keep 3PT volume near `18` attempts a game in `2010–11` and `2011–12`, then raise it every season up to `24` in `2015–16`; pace climbs from 92 to 96 possessions.',
      retireStep1:
        'Open the **Retirements** tab each season to see who retired in real life (Shaquille O’Neal and Yao Ming in 2011, Jason Kidd and Grant Hill in 2013, Steve Nash in 2015, Kobe Bryant in April 2016). After checking MyNBA’s offseason **League History / Retirements**, click **Mark Retired**—or **Skip** to keep them active.',
      retireStep2:
        'If a star refuses to retire in MyNBA, edit their **Roster > Edit Player > Vitals** age before the offseason so CPU retires them, or release them to Free Agency with a 0-minute rotation.',
      extraNote: {
        label: 'Injured All Season:',
        body: 'Greg Oden, Jeff Pendergraph and Jonas Jerebko missed all of 2010–11 and Yao Ming played only five games: put them on the injured list or out of the rotation so the sim does not use them.',
      },
      coaches: 'Erik Spoelstra, Gregg Popovich, Steve Kerr',
      relocationWhy:
        'Prevents random CPU moves; the real Brooklyn, Pelicans and Hornets changes still happen at their dates.',
    },
  },
  seasons: LEBRON_SEASONS,
  teams: LEBRON_TEAMS,
  teamMap: LEBRON_TEAM_MAP,
  players: LEBRON_PLAYERS,
  playerMap: LEBRON_PLAYER_MAP,
  trades: [...LEBRON_TRADES, ...LEBRON_LATER_TRADES].sort(byDate),
  retirements: [...LEBRON_RETIREMENTS, ...LEBRON_LATER_RETIREMENTS].sort(byDate),
  signings: [...LEBRON_SIGNINGS, ...LEBRON_LATER_SIGNINGS].sort(byDate),
  sliders: LEBRON_SLIDER_PROFILES,
};

// Steph Era players: Opening Night 2016 plus everyone who joins through 2025–26, each with the seasons
// in which he was one of his team's five most frequent starters (Game Day and the rosters use it).
const STEPH_PLAYERS: Player[] = (() => {
  const startsIn: Record<string, SeasonId[]> = {};
  for (const [season, ids] of Object.entries(STEPH_STARTERS) as [SeasonId, string[]][]) {
    for (const id of ids) (startsIn[id] ??= []).push(season);
  }
  return [...STEPH_PLAYERS_DATABASE, ...STEPH_LATER_PLAYERS].map((p) => ({ ...p, startsIn: startsIn[p.id] ?? [] }));
})();
const STEPH_PLAYER_MAP: Record<string, Player> = Object.fromEntries(STEPH_PLAYERS.map((p) => [p.id, p]));

const STEPH: EraDataset = {
  meta: {
    id: 'steph',
    name: 'Steph Era',
    range: '2016–2026',
    startSeason: '2016-17',
    startLabel: '2016–17',
    endLabel: '2025–26',
    storageKey: 'steph-era-trade-ledger-v1',
    legacyStorageKeys: [],
    readySeasons: 'all',
    signingsReadySeasons: 'all',
    rosters: {
      kicker: 'NBA 2K Steph Era Start · Opening Night 2016–17 Rosters (30 Teams)',
      title: '2K Steph Era Starting Rosters',
      blurb:
        'All 30 teams on Opening Night 2016 (Oct 25): Kevin Durant joins Stephen Curry, Klay Thompson and Draymond Green in Golden State, LeBron’s champion Cavaliers, Dwyane Wade in Chicago, Westbrook alone in Oklahoma City and rookies Ben Simmons, Brandon Ingram and Jaylen Brown. Locked as your starting baseline.',
      defaultRole: '2016–17 Opening Night Roster',
    },
    guide: {
      step1Label: 'Step 1 · Load the 2016–17 Steph Era',
      step1Title: 'Start From the Official Era Rosters',
      step1Body:
        'Start a MyNBA Eras save in the Steph Era (Opening Night Oct 25, 2016) with the official 2K rosters and leave them unedited. Select all 30 teams so you act as league commissioner.',
      teamControlValue: 'All 30 Teams',
      rulesWhy:
        'Keeps the league at 30 teams with no random CPU expansions or moves. The real rule changes (play-in from 2020–21, NBA Cup from 2023–24) arrive with the game’s own calendar.',
      partBTitle: 'B. Big Summers & Deadline Workflow',
      partBRange: '2016–17 Base · 2017–2026',
      partBSteps: [
        {
          label: 'Step 1 · Superteams',
          title: '2017, 2018 and 2019 Reshape the League',
          body: 'Kyrie to Boston, Chris Paul to Houston and Paul George to Oklahoma City (2017), LeBron to the Lakers and Kawhi to Toronto (2018), Anthony Davis to the Lakers, Kawhi and George to the Clippers and Durant to Brooklyn (2019): keep **Trade Override ON** all summer and follow the **Trades** and **Signings** tabs day by day.',
        },
        {
          label: 'Step 2 · The 2020 Bubble',
          title: 'A Season That Ends in October',
          body: 'Real life paused in March 2020 and finished in Orlando; the 2020 draft (Nov 18) and free agency (Nov 20) came months late and 2020–21 started on Dec 22 with 72 games. MyNBA plays a normal calendar: run those cards before your 2020–21 opener.',
        },
        {
          label: 'Step 3 · Trade Deadlines',
          title: 'Harden, Durant, Luka',
          body: 'Blake Griffin (2018), Harden to Brooklyn (Jan 2021), Harden for Simmons (2022), Durant and Kyrie out of Brooklyn (2023), Luka Dončić to the Lakers (2025): set the Agenda to that week and run the **Trades** cards with **Trade Override ON**.',
        },
        {
          label: 'Step 4 · Draft Classes',
          title: 'Keep the Real Rookies Coming',
          body: 'If your save uses fictional draft classes, load each real class from **2K Share** via **Scouting > Load Draft Class** so Luka Dončić, Zion Williamson, Victor Wembanyama and Cooper Flagg arrive on schedule.',
        },
      ],
      resources: [
        {
          label: 'Starting Rosters:',
          body: 'Official NBA 2K Steph Era rosters (MyNBA Eras). Install the latest 2K roster update before creating your save.',
        },
        {
          label: 'Ten Seasons:',
          body: 'From Opening Night 2016 to the end of 2025–26: every trade, signing and retirement that changed a real roster, with the real schedule of 2016–17. The season after (2026–27) is the Current Season.',
        },
      ],
      turningPoints:
        'Keep 3PT volume near `27` attempts a game in `2016–17`, then raise it every season to `35` in `2021–22` and `37` from `2024–25`; pace jumps from 96 to 100 possessions in `2018–19`.',
      retireStep1:
        'Open the **Retirements** tab each season to see who retired in real life (Paul Pierce in 2017, Manu Ginóbili in 2018, Dirk Nowitzki and Dwyane Wade in 2019, Vince Carter in 2020, Carmelo Anthony in 2023). After checking MyNBA’s offseason **League History / Retirements**, click **Mark Retired**—or **Skip** to keep them active.',
      retireStep2:
        'If a star refuses to retire in MyNBA, edit their **Roster > Edit Player > Vitals** age before the offseason so CPU retires them, or release them to Free Agency with a 0-minute rotation.',
      extraNote: {
        label: 'Injured All Season:',
        body: 'Some stars missed whole seasons: Kevin Durant (2019–20), Klay Thompson (2019–20 and 2020–21), Kawhi Leonard and Jamal Murray (2021–22), Ben Simmons (2021–22). Put them on the injured list or out of the rotation so the sim does not use them.',
      },
      coaches: 'Steve Kerr, Gregg Popovich, Erik Spoelstra',
      relocationWhy: 'Prevents random CPU moves; the 30 franchises stay as they are through 2026.',
    },
  },
  seasons: STEPH_SEASONS,
  teams: MODERN_TEAMS,
  teamMap: MODERN_TEAM_MAP,
  players: STEPH_PLAYERS,
  playerMap: STEPH_PLAYER_MAP,
  trades: STEPH_LATER_TRADES,
  retirements: STEPH_LATER_RETIREMENTS,
  signings: STEPH_LATER_SIGNINGS,
  sliders: STEPH_SLIDER_PROFILES,
};

const MODERN: EraDataset = {
  meta: {
    id: 'modern',
    name: 'Current Season',
    // Empty on purpose: the Current Season shows no «2026–27» beside its name.
    range: '',
    // The season being played (2016–17 to 2025–26 are the Steph Era).
    startSeason: '2026-27',
    startLabel: '2026–27',
    endLabel: '2026–27',
    storageKey: 'modern-era-trade-ledger-v1',
    legacyStorageKeys: [],
    // The season being played: moves are added as they happen.
    readySeasons: 'all',
    signingsReadySeasons: 'all',
    rosters: {
      kicker: 'NBA 2K Modern Era Start · Opening Night Rosters (30 Teams)',
      title: '2K Modern Era Starting Rosters',
      blurb:
        'All 30 teams on Opening Night 2026 (Oct 20): the champion Knicks, Giannis in Miami, Jaylen Brown in Philadelphia, Kawhi in Toronto, Ja Morant in Portland and rookies AJ Dybantsa, Darryn Peterson and Cameron Boozer. Locked as your starting baseline.',
      defaultRole: '2026–27 Opening Night Roster',
    },
    guide: {
      step1Label: 'Step 1 · Load the Modern Era',
      step1Title: 'Start From the Official Current Rosters',
      step1Body:
        'Start a MyNBA Eras save in the Modern Era with the official 2K rosters (install the latest roster update first) and leave them unedited. Select all 30 teams so you act as league commissioner. If your roster update already includes a trade listed in the **Trades** tab, simply mark it as executed.',
      teamControlValue: 'All 30 Teams',
      rulesWhy:
        'Keeps the league at 30 teams with today’s rules (play-in, NBA Cup, coach’s challenge) instead of random CPU votes on expansion or rule changes.',
      partBTitle: 'B. Roster Updates & Draft Workflow',
      partBRange: '2026–27 Base · 2027 Draft',
      partBSteps: [
        {
          label: 'Step 1 · Roster Update',
          title: 'Start From the Latest Official Rosters',
          body: 'Download the latest official roster in **Roster Creator / 2K Share** before creating the save. Trades and signings made after Opening Night are listed in the app so you can reproduce them in your save, or mark them as executed if your roster already has them.',
        },
        {
          label: 'Step 2 · Two-Way Spots',
          title: 'Track Two-Way and 10-Day Signings',
          body: 'Two-way and 10-day signings appear in the **Signings** tab. Sign the ones that matter to you from the free-agent pool; skip the rest without affecting the reality %.',
        },
        {
          label: 'Step 3 · 2027 Draft',
          title: 'Use the Real Class When It Is Out',
          body: 'MyNBA generates a fictional 2027 class. When a real 2027 draft class appears on **2K Share**, load it via **Scouting > Load Draft Class** so the real prospects arrive.',
        },
      ],
      resources: [
        {
          label: 'Starting Rosters:',
          body: 'Official NBA 2K rosters (latest roster update). The app’s baseline is Opening Night, Oct 20, 2026.',
        },
        {
          label: 'Season in progress:',
          body: 'This season is still being played: trades, signings and the real schedule results are added as they happen.',
        },
      ],
      turningPoints:
        'Start from 2K’s default sliders: the game is tuned for today’s NBA. Only push `3PT Attempt Tendency` up a bit so the sim reaches ~38 threes per game.',
      retireStep1:
        'Retirements will appear in the **Retirements** tab when they happen in real life. After checking MyNBA’s offseason **League History / Retirements**, click **Mark Retired**—or **Skip** to keep them active.',
      retireStep2:
        'If a veteran refuses to retire in MyNBA, edit their **Roster > Edit Player > Vitals** age before the offseason so CPU retires them, or release them to Free Agency with a 0-minute rotation.',
      extraNote: {
        label: 'Live Season:',
        body: 'Unlike the historical eras, this one is happening now: come back after each trade or signing to keep your save in step with the real NBA.',
      },
      coaches: 'Mike Brown, Mark Daigneault, Erik Spoelstra',
      relocationWhy: 'Prevents franchises from moving or rebranding in the middle of today’s league.',
    },
  },
  seasons: MODERN_SEASONS,
  teams: MODERN_TEAMS,
  teamMap: MODERN_TEAM_MAP,
  players: MODERN_PLAYERS_DATABASE,
  playerMap: MODERN_PLAYER_MAP,
  trades: MODERN_TRADES,
  retirements: MODERN_RETIREMENTS,
  signings: MODERN_SIGNINGS,
  sliders: MODERN_SLIDER_PROFILES,
};

export const ERA_DATASETS: Record<EraId, EraDataset> = { magic: MAGIC, jordan: JORDAN, kobe: KOBE, lebron: LEBRON, steph: STEPH, modern: MODERN };
// Players the era files list without a number get the one from the real rosters (cards, Game Day jerseys).
for (const [id, d] of Object.entries(ERA_DATASETS)) fillJerseys(id, d.players);
export const ERA_ORDER: EraId[] = ['magic', 'jordan', 'kobe', 'lebron', 'steph', 'modern'];

export function isSeasonReady(meta: EraMeta, season: SeasonId) {
  return meta.readySeasons === 'all' || meta.readySeasons.includes(season);
}

export function areSigningsReady(meta: EraMeta, season: SeasonId) {
  return meta.signingsReadySeasons === 'all' || meta.signingsReadySeasons.includes(season);
}
