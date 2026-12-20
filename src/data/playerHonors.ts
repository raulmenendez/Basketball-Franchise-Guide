/**
 * Career honors used to flag the stars of each roster at a glance.
 *
 * - 'legend': named to the NBA 75th Anniversary Team (2021).
 * - 'hof': inducted as a player into the Naismith Basketball Hall of Fame
 *   (through the class of 2025) but not on the 75th Anniversary Team.
 *
 * Keys are player ids from both eras. Kobe Era ids are slugified names, so a few
 * players appear twice (e.g. 'shaquille-oneal' / 'shaquille-o-neal').
 */
export type PlayerHonor = 'legend' | 'hof';

const NBA_75: string[] = [
  // LeBron Era newcomers and young stars on the 75th Anniversary Team
  'anthony-davis',
  'damian-lillard',
  'giannis-antetokounmpo',
  'james-harden',
  'kawhi-leonard',
  'stephen-curry',
  'allen-iverson',
  'carmelo-anthony',
  'charles-barkley',
  'chris-paul',
  'clyde-drexler',
  'david-robinson',
  'dennis-rodman',
  'dirk-nowitzki',
  'dominique-wilkins',
  'dwyane-wade',
  'gary-payton',
  'hakeem-olajuwon',
  'isiah-thomas',
  'james-worthy',
  'jason-kidd',
  'john-stockton',
  'karl-malone',
  'kevin-durant',
  'kevin-garnett',
  'kevin-mchale',
  'kobe-bryant',
  'larry-bird',
  'lebron-james',
  'magic-johnson',
  'michael-jordan',
  'moses-malone',
  'patrick-ewing',
  'paul-pierce',
  'ray-allen',
  'reggie-miller',
  'robert-parish',
  'russell-westbrook',
  'scottie-pippen',
  'shaquille-oneal',
  'shaquille-o-neal',
  'steve-nash',
  'tim-duncan',
];

const HALL_OF_FAME: string[] = [
  'alonzo-mourning',
  'arvydas-sabonis',
  'ben-wallace',
  'bernard-king',
  'chauncey-billups',
  'chris-bosh',
  'chris-mullin',
  'chris-webber',
  'dikembe-mutombo',
  'drazen-petrovic',
  'dwight-howard',
  'grant-hill',
  'joe-dumars',
  'manu-ginobili',
  'maurice-cheeks',
  'mitch-richmond',
  'pau-gasol',
  'sarunas-marciulionis',
  'tim-hardaway',
  'toni-kukoc',
  'tony-parker',
  'tracy-mcgrady',
  'vince-carter',
  'vlade-divac',
  'walter-davis',
  'yao-ming',
];

const HONORS: Record<string, PlayerHonor> = {
  ...Object.fromEntries(HALL_OF_FAME.map((id) => [id, 'hof' as const])),
  ...Object.fromEntries(NBA_75.map((id) => [id, 'legend' as const])),
};

export const getPlayerHonor = (playerId: string): PlayerHonor | undefined => HONORS[playerId];

/** Every id with an honor, exported so data checks can confirm each one exists. */
export const HONORED_PLAYER_IDS = Object.keys(HONORS);
