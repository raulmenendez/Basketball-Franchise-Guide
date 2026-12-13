import { ArrowLeftRight, GraduationCap, History, ClipboardList, Compass, PenLine, UserMinus, UserPlus, Users } from 'lucide-react';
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
  log: ClipboardList,
  timeline: Compass,
  history: History,
};

export function MobileBottomNav({ activeTab, onSelectTab, badges = {} }: MobileBottomNavProps) {
  const { t, lang } = usePrefs();
  return (
    <nav
      aria-label={t('Mobile primary navigation')}
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-6 h-16 max-w-2xl mx-auto">
        {NAV_ITEMS.filter((item) => item.id !== 'timeline' && item.id !== 'log' && item.id !== 'history').map(({ id, short, shortEs }) => {
          const Icon = ICONS[id];
          const isActive = activeTab === id;
          const badge = badges[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[44px] min-w-[44px] flex flex-col items-center justify-center transition-colors active:scale-[0.97] cursor-pointer ${
                isActive ? 'text-red-700' : 'text-slate-500 hover:text-slate-900'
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
                className={`text-[11px] leading-none mt-1 whitespace-nowrap ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {lang === 'es' ? shortEs : short}
              </span>
              {badge && <span className="sr-only">, {badgeLabel(badge, t)}</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
