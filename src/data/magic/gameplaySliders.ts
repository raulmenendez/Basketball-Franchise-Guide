import { SeasonSliderProfile } from '../gameplaySliders';

/**
 * Magic vs. Bird Era slider presets. League benchmarks from Basketball-Reference league averages.
 * Same 0–100 scale as the Jordan and Kobe Era presets so values stay comparable across eras.
 */
export const MAGIC_SLIDER_PROFILES: SeasonSliderProfile[] = [
  {
    seasonId: '1983-84',
    label: '1983–84 Season (Start)',
    shortLabel: '83–84',
    nbaBenchmarks: {
      ppg: '110.1',
      pace: '101.4',
      gameSpeed: '56 / 100',
      threePa: '2.4',
      threePct: '25.0%',
      fta: '29.7',
    },
    eraRuleNote:
      'Showtime-era basketball: over 100 possessions a game, fast breaks, post-ups and mid-range jumpers. The three-point line is barely used (2.4 attempts a game) and illegal-defense rules ban zones.',
    sliders: [
      {
        category: 'Shooting',
        sliderName: '3PT Attempt Tendency (CPU / Sim)',
        value: '6 / 100',
        effect: 'Keeps league volume near 2–3 3PA per game: the three is a late-clock or end-of-quarter shot.',
      },
      {
        category: 'Shooting',
        sliderName: '3PT Success (User / CPU)',
        value: '40 / 100',
        effect: 'Matches 25% league three-point accuracy (only Bird and a few specialists shoot it well).',
      },
      {
        category: 'Shooting',
        sliderName: 'Mid-Range Attempt & Success',
        value: '72 / 54',
        effect: 'Powers Bird, Dantley, English, Gervin and Aguirre pull-up and turnaround jumpers.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Game Speed / Player Speed',
        value: '56 / 52',
        effect: 'Fastest pace of any era in the app (101 possessions per game).',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Sim Pace / Fast Break Frequency',
        value: '64 / 66',
        effect: 'Showtime Lakers, Denver’s run-and-gun and the Celtics’ outlet passes.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Post Play / Close Shot Tendency',
        value: '72 / 100',
        effect: 'Feeds Kareem, Moses Malone, Parish, Sampson and Gilmore on the block.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'Shooting Foul / Contact Frequency',
        value: '60 / 64',
        effect: 'Produces ~30 FTA per game with physical paint play.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'On-Ball Contest / Help Rotation',
        value: '52 / 40',
        effect: 'Illegal-defense rules: no zones, little help, lots of one-on-one isolation.',
      },
    ],
  },
  {
    seasonId: '1984-85',
    label: '1984–85 Season',
    shortLabel: '84–85',
    nbaBenchmarks: {
      ppg: '110.8',
      pace: '102.1',
      gameSpeed: '56 / 100',
      threePa: '3.1',
      threePct: '28.2%',
      fta: '29.4',
    },
    eraRuleNote:
      'The highest-paced season of the era (102 possessions). Rookies Jordan, Olajuwon and Barkley arrive; the three-pointer is still a rarity but its accuracy improves.',
    sliders: [
      {
        category: 'Shooting',
        sliderName: '3PT Attempt Tendency (CPU / Sim)',
        value: '8 / 100',
        deltaNote: '+2 vs 83–84',
        effect: 'Keeps league volume near 3 3PA per game.',
      },
      {
        category: 'Shooting',
        sliderName: '3PT Success (User / CPU)',
        value: '42 / 100',
        deltaNote: '+2 vs 83–84',
        effect: 'Matches 28% league three-point accuracy.',
      },
      {
        category: 'Shooting',
        sliderName: 'Mid-Range Attempt & Success',
        value: '72 / 54',
        effect: 'Bernard King’s scoring title season: mid-range and post-up jumpers rule.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Game Speed / Player Speed',
        value: '56 / 52',
        effect: 'Fast, up-and-down basketball (102 possessions per game).',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Sim Pace / Fast Break Frequency',
        value: '65 / 66',
        deltaNote: '+1 vs 83–84',
        effect: 'Showtime Lakers and Denver keep the league running.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Post Play / Close Shot Tendency',
        value: '72 / 100',
        effect: 'Kareem, Moses, Parish, Olajuwon and Sampson on the block.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'Shooting Foul / Contact Frequency',
        value: '60 / 64',
        effect: 'Produces ~29 FTA per game.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'On-Ball Contest / Help Rotation',
        value: '52 / 40',
        effect: 'Illegal-defense rules: no zones, lots of isolation.',
      },
    ],
  },
  {
    seasonId: '1985-86',
    label: '1985–86 Season',
    shortLabel: '85–86',
    nbaBenchmarks: {
      ppg: '110.2',
      pace: '102.1',
      gameSpeed: '56 / 100',
      threePa: '3.3',
      threePct: '28.2%',
      fta: '30.3',
    },
    eraRuleNote:
      'Bird’s third straight MVP and the 1986 Celtics: half-court passing, post-ups and very few threes outside Larry Legend.',
    sliders: [
      {
        category: 'Shooting',
        sliderName: '3PT Attempt Tendency (CPU / Sim)',
        value: '8 / 100',
        effect: 'Keeps league volume near 3.3 3PA per game.',
      },
      {
        category: 'Shooting',
        sliderName: '3PT Success (User / CPU)',
        value: '42 / 100',
        effect: 'Matches 28.2% league three-point accuracy.',
      },
      {
        category: 'Shooting',
        sliderName: 'Mid-Range Attempt & Success',
        value: '72 / 54',
        effect: 'Bird, English, Dantley and Wilkins pull-up and turnaround jumpers.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Game Speed / Player Speed',
        value: '56 / 52',
        effect: 'Up-and-down basketball (102.1 possessions per game).',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Sim Pace / Fast Break Frequency',
        value: '65 / 66',
        effect: 'Showtime Lakers, Denver and Boston’s outlet game keep the league running.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Post Play / Close Shot Tendency',
        value: '72 / 100',
        effect: 'Walton, Parish, McHale, Kareem and Olajuwon on the block.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'Shooting Foul / Contact Frequency',
        value: '61 / 64',
        effect: 'Produces ~30 FTA per game.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'On-Ball Contest / Help Rotation',
        value: '52 / 40',
        effect: 'Illegal-defense rules: no zones, lots of isolation.',
      },
    ],
  },
  {
    seasonId: '1986-87',
    label: '1986–87 Season',
    shortLabel: '86–87',
    nbaBenchmarks: {
      ppg: '109.9',
      pace: '100.8',
      gameSpeed: '55 / 100',
      threePa: '4.7',
      threePct: '30.1%',
      fta: '30.5',
    },
    eraRuleNote:
      'Jordan scores 37.1 a game and the three-pointer starts to grow (4.7 attempts, 30%); Magic’s Lakers win the title.',
    sliders: [
      {
        category: 'Shooting',
        sliderName: '3PT Attempt Tendency (CPU / Sim)',
        value: '12 / 100',
        effect: 'Keeps league volume near 4.7 3PA per game.',
      },
      {
        category: 'Shooting',
        sliderName: '3PT Success (User / CPU)',
        value: '44 / 100',
        effect: 'Matches 30.1% league three-point accuracy.',
      },
      {
        category: 'Shooting',
        sliderName: 'Mid-Range Attempt & Success',
        value: '72 / 54',
        effect: 'Jordan, English, Dantley and Wilkins pull-up jumpers.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Game Speed / Player Speed',
        value: '55 / 52',
        effect: 'Up-and-down basketball (100.8 possessions per game).',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Sim Pace / Fast Break Frequency',
        value: '63 / 64',
        effect: 'Showtime Lakers, Denver and Boston’s outlet game keep the league running.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Post Play / Close Shot Tendency',
        value: '70 / 100',
        effect: 'Kareem, McHale, Olajuwon and Malone on the block.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'Shooting Foul / Contact Frequency',
        value: '61 / 64',
        effect: 'Produces ~30 FTA per game.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'On-Ball Contest / Help Rotation',
        value: '52 / 40',
        effect: 'Illegal-defense rules: no zones, lots of isolation.',
      },
    ],
  },
  {
    seasonId: '1987-88',
    label: '1987–88 Season',
    shortLabel: '87–88',
    nbaBenchmarks: {
      ppg: '108.2',
      pace: '99.6',
      gameSpeed: '54 / 100',
      threePa: '5.0',
      threePct: '31.6%',
      fta: '29.1',
    },
    eraRuleNote:
      'Jordan wins MVP and Defensive Player of the Year; the Lakers repeat as champions after a seven-game Finals with Detroit.',
    sliders: [
      {
        category: 'Shooting',
        sliderName: '3PT Attempt Tendency (CPU / Sim)',
        value: '13 / 100',
        effect: 'Keeps league volume near 5.0 3PA per game.',
      },
      {
        category: 'Shooting',
        sliderName: '3PT Success (User / CPU)',
        value: '46 / 100',
        effect: 'Matches 31.6% league three-point accuracy.',
      },
      {
        category: 'Shooting',
        sliderName: 'Mid-Range Attempt & Success',
        value: '72 / 54',
        effect: 'Jordan, English, Bird and Wilkins pull-up jumpers.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Game Speed / Player Speed',
        value: '54 / 52',
        effect: 'Up-and-down basketball (99.6 possessions per game).',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Sim Pace / Fast Break Frequency',
        value: '62 / 62',
        effect: 'Showtime Lakers and Denver still run; Detroit and Chicago slow it down.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Post Play / Close Shot Tendency',
        value: '70 / 100',
        effect: 'Olajuwon, McHale, Malone and Ewing on the block.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'Shooting Foul / Contact Frequency',
        value: '60 / 63',
        effect: 'Produces ~29 FTA per game.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'On-Ball Contest / Help Rotation',
        value: '52 / 40',
        effect: 'Illegal-defense rules: no zones, lots of isolation.',
      },
    ],
  },
  {
    seasonId: '1988-89',
    label: '1988–89 Season',
    shortLabel: '88–89',
    nbaBenchmarks: {
      ppg: '109.2',
      pace: '100.6',
      gameSpeed: '55 / 100',
      threePa: '6.6',
      threePct: '32.3%',
      fta: '28.8',
    },
    eraRuleNote:
      'Charlotte and Miami join the league (25 teams); Detroit’s Bad Boys sweep the Lakers in Kareem’s last season.',
    sliders: [
      {
        category: 'Shooting',
        sliderName: '3PT Attempt Tendency (CPU / Sim)',
        value: '17 / 100',
        effect: 'Keeps league volume near 6.6 3PA per game.',
      },
      {
        category: 'Shooting',
        sliderName: '3PT Success (User / CPU)',
        value: '47 / 100',
        effect: 'Matches 32.3% league three-point accuracy.',
      },
      {
        category: 'Shooting',
        sliderName: 'Mid-Range Attempt & Success',
        value: '72 / 54',
        effect: 'Jordan, English, Dantley and Chambers pull-up jumpers.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Game Speed / Player Speed',
        value: '55 / 52',
        effect: 'Up-and-down basketball (100.6 possessions per game).',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Sim Pace / Fast Break Frequency',
        value: '63 / 63',
        effect: 'Phoenix, Denver and Golden State push pace; Detroit grinds it out.',
      },
      {
        category: 'Offense & Pace',
        sliderName: 'Post Play / Close Shot Tendency',
        value: '70 / 100',
        effect: 'Olajuwon, Malone, Ewing and Laimbeer’s physical post play.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'Shooting Foul / Contact Frequency',
        value: '59 / 62',
        effect: 'Produces ~29 FTA per game.',
      },
      {
        category: 'Defense & Physicality',
        sliderName: 'On-Ball Contest / Help Rotation',
        value: '52 / 40',
        effect: 'Illegal-defense rules: no zones, lots of isolation.',
      },
    ],
  },
];
