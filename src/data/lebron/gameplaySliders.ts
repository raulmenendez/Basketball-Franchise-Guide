import { SeasonSliderProfile } from '../gameplaySliders';

/**
 * LeBron Era sliders, tuned like the Kobe Era ones from the real league averages
 * (Basketball-Reference team stats: 99.6 PPG, 92.1 pace, 18.0 3PA at 35.8%, 24.4 FTA).
 */
export const LEBRON_SLIDER_PROFILES: SeasonSliderProfile[] = [
  {
    seasonId: '2010-11',
    label: '2010–11 Season',
    shortLabel: '10–11',
    nbaBenchmarks: {
      ppg: '99.6',
      pace: '92.1',
      gameSpeed: '51 / 100',
      threePa: '18.0',
      threePct: '35.8%',
      fta: '24.4',
    },
    eraRuleNote:
      'The first season of the Heat’s Big Three: a half-court league (92 possessions) where the three is still a role-player shot (18 attempts a game) and big men like Howard, Gasol, Duncan and Dirk carry the offense inside the arc.',
    sliders: [
      {
        category: 'Shooting',
        sliderName: '3PT Attempt Tendency (CPU / Sim)',
        value: '50 / 100',
        effect: 'Keeps volume at ~18 3PA per game: shooters like Ray Allen, Kyle Korver and Peja are specialists, not the whole offense.',
      },
      {
        category: 'Shooting',
        sliderName: '3PT Success (User / CPU)',
        value: '52 / 100',
        deltaNote: '+1 vs 09–10',
        effect: 'Matches 35.8% league accuracy.',
      },
      {
        category: 'Shooting',
        sliderName: 'Mid-Range Attempt & Success',
        value: '57 / 51',
        effect: 'Dirk’s fadeaway, Kobe, Carmelo, Wade and LeBron live in the mid-range.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Game Speed / Player Speed',
        value: '51 / 52',
        effect: 'Same rhythm as 2009–10; Miami and Oklahoma City run, most teams walk it up.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Post Play / Close Shot Tendency',
        value: '55 / 100',
        effect: 'Howard, Gasol, Bynum, Duncan, Al Jefferson and Zach Randolph still get post touches every trip.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Sim Pace / Fast Break Frequency',
        value: '47 / 55',
        deltaNote: '-1 vs 09–10',
        effect: 'Matches ~92 possessions and 99.6 PPG.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'Shooting Foul / Contact Frequency',
        value: '52 / 52',
        effect: 'Produces ~24.4 FTA per game.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'On-Ball Contact / Hand-Check',
        value: '44 / 100',
        deltaNote: 'Hand-check banned',
        effect: 'Unchanged since 2004–05.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'Help Defense & Zone Rotations',
        value: '68 / 100',
        effect: 'Thibodeau’s Bulls, Boston and Dallas’ zone: strong-side overloads and help at the rim win games.',
      },
    ],
  },
];
