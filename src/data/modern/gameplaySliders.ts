import { SeasonSliderProfile } from '../gameplaySliders';

/**
 * Modern Era sliders. NBA 2K's default sliders are tuned for today's game, so the profile stays
 * close to 50 and only nudges what the default sim gets wrong. Benchmarks: 2026–27 league
 * averages through early December (Basketball-Reference team stats).
 */
export const MODERN_SLIDER_PROFILES: SeasonSliderProfile[] = [
  {
    seasonId: '2026-27',
    label: '2026–27 Season',
    shortLabel: '26–27',
    nbaBenchmarks: {
      ppg: '112.8',
      pace: '98.1',
      gameSpeed: '50 / 100',
      threePa: '37.9',
      threePct: '35.3%',
      fta: '24.0',
    },
    eraRuleNote:
      'Today’s game: almost 38 threes a night, pace near 98 and scoring a little below last season’s 115.6. 2K’s defaults already play this way, so start from the default sliders and only make these small corrections.',
    sliders: [
      {
        category: 'Shooting',
        sliderName: '3PT Attempt Tendency (CPU / Sim)',
        value: '72 / 100',
        effect: 'Keeps league volume around 37–38 3PA per game; the default sim tends to settle a few attempts lower.',
      },
      {
        category: 'Shooting',
        sliderName: '3PT Success (User / CPU)',
        value: '50 / 100',
        effect: 'Default accuracy already lands near the real 35–36%.',
      },
      {
        category: 'Shooting',
        sliderName: 'Mid-Range Attempt & Success',
        value: '40 / 50',
        effect: 'The mid-range is a specialist shot now (Durant, Booker, DeRozan-style scorers), not a team staple.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Game Speed / Player Speed',
        value: '50 / 50',
        effect: 'Default speed matches the modern up-and-down rhythm.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Post Play / Close Shot Tendency',
        value: '45 / 100',
        effect: 'Rim attacks and lobs instead of back-to-the-basket post-ups (Jokić and Embiid are the exceptions).',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Sim Pace / Fast Break Frequency',
        value: '55 / 55',
        effect: 'Matches ~98 possessions and about 113 points per team.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'Shooting Foul / Contact Frequency',
        value: '50 / 50',
        effect: 'Produces ~24 free-throw attempts per game.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'Help Defense & Zone Rotations',
        value: '60 / 100',
        effect: 'Switching, zone looks and help at the rim are legal and everywhere.',
      },
    ],
  },
];
