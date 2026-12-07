import { motion } from 'framer-motion';
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from 'react';

type PointerState = { x: number; y: number; isHovering: boolean };
type CursorProps = { x: number; y: number; isHovering?: boolean };

const INTERACTIVE =
  'a, button, input, select, textarea, label, [role="button"], .cursor-pointer';
const FINE_POINTER = '(hover: hover) and (pointer: fine)';

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(FINE_POINTER);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

function Saber({ x, y, isHovering }: CursorProps) {
  const [angle, setAngle] = useState(-45);
  const prevRef = useRef({ x, y });

  useEffect(() => {
    const dx = x - prevRef.current.x;
    const dy = y - prevRef.current.y;
    prevRef.current = { x, y };
    if (Math.hypot(dx, dy) > 0.5) {
      setAngle((Math.atan2(dy, dx) * 180) / Math.PI);
    }
  }, [x, y]);

  return (
    <motion.div
      className="fixed top-0 left-0 pointer-events-none z-50"
      style={{ x, y }}
    >
      <motion.div
        className="absolute left-0 top-0 flex items-center"
        animate={{ rotate: angle }}
        transition={{ type: 'spring', stiffness: 230, damping: 21 }}
        style={{ transformOrigin: '4px 0px', translateY: '-50%' }}
      >
        <div className="relative w-[10px] h-[7px] rounded-[2px] bg-gradient-to-b from-zinc-300 via-zinc-500 to-zinc-700 shadow-md">
          <div className="absolute left-[2px] top-0 w-[1px] h-full bg-zinc-800/60" />
          <div className="absolute left-[5px] top-0 w-[1px] h-full bg-zinc-800/60" />
          <div className="absolute right-[1.5px] top-[2px] w-[2px] h-[3px] rounded-[1px] bg-red-500/80" />
        </div>

        <motion.div
          className="relative h-[6px] w-[46px] rounded-full"
          animate={{ opacity: [0.92, 1, 0.9, 1], scaleY: [1, 1.12, 1] }}
          transition={{ duration: 1.4, repeat: Infinity }}
          style={{
            background:
              'linear-gradient(to right, rgba(103,232,249,0.9), rgba(103,232,249,0.55) 70%, transparent)',
            boxShadow: isHovering
              ? '0 0 14px rgba(34,211,238,1), 0 0 34px rgba(34,211,238,0.6)'
              : '0 0 10px rgba(34,211,238,0.85), 0 0 24px rgba(34,211,238,0.45)',
          }}
        >
          <div className="absolute inset-y-[1.5px] left-0 right-[6px] rounded-full bg-white/95" />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function CustomCursor({
  cursor: Cursor,
}: {
  cursor: ComponentType<CursorProps>;
}) {
  const finePointer = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(FINE_POINTER).matches,
    () => false
  );
  const [pointer, setPointer] = useState<PointerState | null>(null);

  useEffect(() => {
    if (!finePointer) return;

    const style = document.createElement('style');
    style.textContent = 'html, html * { cursor: none !important; }';

    let latest: PointerState = { x: 0, y: 0, isHovering: false };
    let frame = 0;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      if (!style.isConnected) document.head.appendChild(style);
      latest = {
        x: event.clientX,
        y: event.clientY,
        isHovering:
          event.target instanceof Element &&
          event.target.closest(INTERACTIVE) !== null,
      };
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          setPointer(latest);
        });
      }
    };
    const onLeave = () => setPointer(null);

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(frame);
      style.remove();
    };
  }, [finePointer]);

  if (!finePointer || !pointer) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 2147483647,
      }}
    >
      <Cursor x={pointer.x} y={pointer.y} isHovering={pointer.isHovering} />
    </div>
  );
}

export default function SaberCursor() {
  return <CustomCursor cursor={Saber} />;
}
