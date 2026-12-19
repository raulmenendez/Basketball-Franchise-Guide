import { ArrowLeftRight, CalendarDays, GraduationCap, History, ClipboardList, Compass, PenLine, Trophy, UserMinus, UserPlus, Users } from 'lucide-react';
import { usePrefs } from '../i18n/PreferencesContext';
import { ActiveTab, NAV_ITEMS } from './TopBar';
import { badgeLabel, NavBadge, NavBadges } from '../utils/pendingBadges';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  /** Still to do in the active season, per section */
  badges?: NavBadges;
}

/** Red badge on the icon's top-right corner, cut out from the bar: with the count, or empty when there is no number to give. */
function IconBadge({ badge }: { badge?: NavBadge }) {
  if (!badge) return null;
  if ('dot' in badge) {
    return (
      <span
        aria-hidden="true"
        className="absolute -top-2 left-3 w-[17px] h-[17px] rounded-full bg-[#dc2626] ring-2 ring-white"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="absolute -top-2 left-3 min-w-[17px] h-[17px] px-1 rounded-full bg-[#dc2626] text-[#fff] text-[10.5px] font-bold leading-[17px] text-center tabular-nums ring-2 ring-white"
    >
      {badge.count > 99 ? '99+' : badge.count}
    </span>
  );
}

const ICONS: Record<ActiveTab, typeof ArrowLeftRight> = {
  queue: ArrowLeftRight,
  signings: PenLine,
  retirements: UserMinus,
  rosters: Users,
  freeAgents: UserPlus,
  draft: GraduationCap,
  standings: Trophy,
  log: ClipboardList,
  timeline: Compass,
  history: History,
  gameDay: CalendarDays,
};

/** The Agenda, raised in the middle of the bar: the reference point the other sections hang from. */
function AgendaButton({ active, badge, onClick }: { active: boolean; badge?: NavBadge; onClick: () => void }) {
  const { t } = usePrefs();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className="relative min-w-0 flex flex-col items-center justify-end pb-2 cursor-pointer active:scale-[0.97]"
    >
      <span
        className={`absolute left-1/2 -translate-x-1/2 -top-[22px] w-[58px] h-[58px] rounded-full inline-flex items-center justify-center shadow-lg border-4 border-white text-[#fff] transition-colors ${
          active ? 'bg-brand-orange' : 'bg-brand-navy dark:bg-[#1b2d4d]'
        }`}
        aria-hidden="true"
      >
        <CalendarDays className="w-6 h-6" strokeWidth={2} />
        {badge &&
          ('dot' in badge ? (
            <span className="absolute -top-1.5 -right-1.5 w-[18px] h-[18px] rounded-full bg-[#dc2626] ring-2 ring-white" />
          ) : (
            <span className="absolute -top-1.5 -right-2 min-w-[20px] h-[20px] px-1 rounded-full bg-[#dc2626] text-[#fff] text-[10.5px] font-bold leading-[20px] text-center tabular-nums ring-2 ring-white">
              {badge.count > 99 ? '99+' : badge.count}
            </span>
          ))}
      </span>
      <span className={`text-[10.5px] leading-none font-semibold ${active ? 'text-brand-ink' : 'text-slate-900'}`}>{t('Agenda')}</span>
      {badge && <span className="sr-only">, {badgeLabel(badge, t)}</span>}
    </button>
  );
}

export function MobileBottomNav({ activeTab, onSelectTab, badges = {} }: MobileBottomNavProps) {
  const { t, lang } = usePrefs();
  const items = NAV_ITEMS.filter((item) => item.id !== 'timeline' && item.id !== 'log' && item.id !== 'history');
  return (
    <nav
      aria-label={t('Mobile primary navigation')}
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-[repeat(3,minmax(0,1fr))_56px_repeat(4,minmax(0,1fr))] h-16 max-w-2xl mx-auto">
        {items.slice(0, 3).map((item) => tabButton(item))}
        <AgendaButton active={activeTab === 'history' || activeTab === 'gameDay'} badge={badges.history} onClick={() => onSelectTab('history')} />
        {items.slice(3).map((item) => tabButton(item))}
      </div>
    </nav>
  );

  function tabButton({ id, short, shortEs }: (typeof NAV_ITEMS)[number]) {
    const Icon = ICONS[id];
    const isActive = activeTab === id;
    const badge = badges[id];
    return (
      <button
        key={id}
        type="button"
        onClick={() => onSelectTab(id)}
        aria-current={isActive ? 'page' : undefined}
        className={`relative min-h-[44px] min-w-0 flex flex-col items-center justify-center transition-colors active:scale-[0.97] cursor-pointer ${
          isActive ? 'text-brand-ink' : 'text-slate-500 hover:text-slate-900'
        }`}
      >
        {isActive && (
          <span
            className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-b bg-brand-orange"
            aria-hidden="true"
          />
        )}
        <span className="relative inline-flex">
          <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.25 : 1.75} />
          <IconBadge badge={badge} />
        </span>
        <span
          className={`text-[9.5px] tracking-[-0.02em] min-[390px]:text-[10px] min-[420px]:text-[11px] min-[420px]:tracking-normal leading-none mt-1 whitespace-nowrap ${
            isActive ? 'font-semibold' : 'font-medium'
          }`}
        >
          {lang === 'es' ? shortEs : short}
        </span>
        {badge && <span className="sr-only">, {badgeLabel(badge, t)}</span>}
      </button>
    );
  }
}
