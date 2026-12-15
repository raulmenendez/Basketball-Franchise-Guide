import { HistoricalRetirement } from '../../types/nba';

/**
 * NBA 2K LeBron Era retirements. Source: Wikipedia, "List of 2010–11 NBA season transactions".
 * Summer retirements (Shaquille O’Neal, June 2011) belong to the season that follows.
 */
export const LEBRON_RETIREMENTS: HistoricalRetirement[] = [
  // ===== 2010–11 =====
  {
    id: 'l-ret-2010-fabricio-oberto',
    playerId: 'fabricio-oberto',
    date: '2010-11-04',
    displayDate: 'Nov 4, 2010',
    season: '2010-11',
    teamId: 'POR',
    tier: 'Veteran',
    summary: 'The Argentine center retired after five games with Portland because of recurring heart palpitations.',
    nba2kExecutionNote: 'Mark Retired on Nov 4, 2010 (or release him to free agency) and sign a replacement center for Portland.',
  },
];
