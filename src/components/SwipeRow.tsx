import { useRef, useState, type ReactNode, type PointerEvent } from 'react';
import { Check, SkipForward } from 'lucide-react';

interface SwipeRowProps {
  /** Right swipe. */
  onSwipeRight: () => void;
  /** Left swipe. */
  onSwipeLeft: () => void;
  rightLabel: string;
  leftLabel: string;
  className: string;
  children: ReactNode;
  /** Wrapper element: an item of a list, or a plain block. */
  as?: 'li' | 'div';
  /** No swiping, e.g. for a card already decided. */
  disabled?: boolean;
}

/** Past this share of the row's width the swipe counts. */
const THRESHOLD = 0.35;

/**
 * A list row that can be swiped: right for done, left for skip.
 * Vertical scrolling still works (touch-action: pan-y) and a tap after a
 * swipe is swallowed so the row's own buttons don't fire.
 */
export function SwipeRow({ onSwipeRight, onSwipeLeft, rightLabel, leftLabel, className, children, as = 'li', disabled = false }: SwipeRowProps) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const dragging = useRef(false);
  const swallowClick = useRef(false);
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState<0 | 1 | -1>(0);
  const width = useRef(1);

  const reset = () => {
    start.current = null;
    dragging.current = false;
    setDx(0);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    width.current = e.currentTarget.getBoundingClientRect().width || 1;
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const mx = e.clientX - s.x;
    const my = e.clientY - s.y;
    if (!dragging.current) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) {
        start.current = null; // the user is scrolling
        return;
      }
      if (Math.abs(mx) < 10) return;
      dragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      window.getSelection()?.removeAllRanges(); // a mouse drag would select text
    }
    setDx(mx);
  };

  const onPointerUp = () => {
    if (!dragging.current) {
      start.current = null;
      return;
    }
    swallowClick.current = true;
    const share = dx / width.current;
    if (Math.abs(share) >= THRESHOLD) {
      const dir = share > 0 ? 1 : -1;
      setLeaving(dir);
      window.setTimeout(() => {
        if (dir > 0) onSwipeRight();
        else onSwipeLeft();
        // A card that stays in the list (now done or skipped) slides back in.
        setLeaving(0);
        setDx(0);
      }, 180);
      start.current = null;
      dragging.current = false;
    } else {
      reset();
    }
  };

  const Wrapper = as;
  const past = Math.abs(dx) / width.current >= THRESHOLD;
  const offset = leaving ? `${leaving * 110}%` : `${dx}px`;
  const animate = leaving || !dragging.current;

  return (
    <Wrapper className="relative rounded-xl overflow-hidden">
      {/* What the swipe does, revealed behind the card */}
      {(dx !== 0 || leaving !== 0) && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 flex items-center px-5 text-[13px] font-bold text-[#fff] ${
            (leaving || dx) > 0 ? 'justify-start bg-[#059669]' : 'justify-end bg-[#64748b]'
          }`}
        >
          {(leaving || dx) > 0 ? (
            <span className={`inline-flex items-center gap-1.5 transition-transform ${past || leaving ? 'scale-110' : 'opacity-80'}`}>
              <Check className="w-5 h-5" strokeWidth={2.5} />
              {rightLabel}
            </span>
          ) : (
            <span className={`inline-flex items-center gap-1.5 transition-transform ${past || leaving ? 'scale-110' : 'opacity-80'}`}>
              {leftLabel}
              <SkipForward className="w-5 h-5" />
            </span>
          )}
        </div>
      )}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={reset}
        onClickCapture={(e) => {
          if (swallowClick.current) {
            swallowClick.current = false;
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        style={{
          transform: `translateX(${offset})`,
          transition: animate ? 'transform 180ms ease-out' : 'none',
          touchAction: 'pan-y',
          userSelect: dx !== 0 ? 'none' : undefined,
        }}
        className={`relative ${className}`}
      >
        {children}
      </div>
    </Wrapper>
  );
}
