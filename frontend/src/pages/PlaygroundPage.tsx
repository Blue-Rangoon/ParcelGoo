import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, Plus, RotateCcw } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../context/ThemeContext';
import type { AppRoute } from './LandingPage';
import './PlaygroundPage.css';

const STATES = ['idle', 'dragging', 'settling'] as const;
type HeftState = (typeof STATES)[number];

const G = 1800;
const SUBSTEP = 1 / 120;
const VEL_ITERATIONS = 8;
const POS_ITERATIONS = 3;
const POS_PERCENT = 0.8;
const FRICTION = 0.5;
const SLOP = 0.5;
const SLEEP_SPEED = 5;
const SLEEP_FRAMES = 24;

interface HeftBodySpec {
  w: number;
  h: number;
  label?: string;
  fontSize?: number;
  x?: number;
  y?: number;
}

interface Body extends HeftBodySpec {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  invMass: number;
  kinematic: boolean;
}

interface Manifold {
  a: Body;
  b: Body | null;
  nx: number;
  ny: number;
  key: string;
  invSum: number;
  jn: number;
  jt: number;
}

class VelocityTracker {
  private samples: { t: number; v: number }[] = [];

  push(value: number, t = performance.now()) {
    this.samples.push({ t, v: value });
    const cutoff = t - 120;
    while (this.samples.length > 2 && this.samples[0]!.t < cutoff) this.samples.shift();
  }

  read(now = performance.now()): number {
    const recent = this.samples.filter((sample) => sample.t >= now - 80);
    const samples = recent.length >= 2 ? recent : this.samples;
    if (samples.length < 2) return 0;
    const first = samples[0]!;
    const last = samples[samples.length - 1]!;
    const elapsed = (last.t - first.t) / 1000;
    return elapsed > 0 ? (last.v - first.v) / elapsed : 0;
  }
}

const INITIAL_BODIES: HeftBodySpec[] = [
  { w: 90, h: 56, label: 'Mean' },
  { w: 70, h: 52, label: 'Median' },
  { w: 120, h: 40, label: 'Std-Dev' },
  { w: 74, h: 52, label: 'Mid-Point' },
  { w: 72, h: 48, label: 'Q1' },
  { w: 48, h: 40, label: 'Q3' },
];

interface HeftProps {
  height?: number;
  initialBodies: HeftBodySpec[];
  startAsleep?: boolean;
  onContacts?: (count: number) => void;
  spawnCount?: number;
  label?: string;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

function Heft({
  height = 440,
  initialBodies,
  startAsleep = false,
  onContacts,
  spawnCount = 0,
  label = 'Interactive physics playground',
}: HeftProps) {
  const reduced = useReducedMotion();
  const [state, setState] = useState<HeftState>('idle');
  const [ids, setIds] = useState<number[]>([]);
  const container = useRef<HTMLDivElement>(null);
  const bodies = useRef<Body[]>([]);
  const elements = useRef(new Map<number, HTMLDivElement>());
  const raf = useRef(0);
  const running = useRef(false);
  const stillFrames = useRef(0);
  const nextId = useRef(0);
  const lastContacts = useRef(-1);
  const deepOverlap = useRef(false);
  const contactCache = useRef(new Map<string, { jn: number; jt: number }>());
  const onContactsRef = useRef(onContacts);
  onContactsRef.current = onContacts;
  const drag = useRef<{
    id: number;
    dx: number;
    dy: number;
    tx: VelocityTracker;
    ty: VelocityTracker;
    targetX: number;
    targetY: number;
  } | null>(null);

  const bounds = useCallback(() => {
    const element = container.current;
    return { w: element?.clientWidth ?? 600, h: element?.clientHeight ?? height };
  }, [height]);

  const step = useCallback(
    (dt: number): number => {
      const { w: width, h: boardHeight } = bounds();
      const currentBodies = bodies.current;
      const cache = contactCache.current;

      const activeDrag = drag.current;
      if (activeDrag) {
        const body = currentBodies.find((item) => item.id === activeDrag.id);
        if (body) {
          body.vx = activeDrag.tx.read();
          body.vy = activeDrag.ty.read();
          body.x = activeDrag.targetX;
          body.y = activeDrag.targetY;
        }
      }

      for (const body of currentBodies) {
        if (!body.kinematic) body.vy += G * dt;
      }

      const manifolds: Manifold[] = [];
      const addContact = (a: Body, b: Body | null, nx: number, ny: number, key: string) => {
        const previous = cache.get(key);
        manifolds.push({
          a,
          b,
          nx,
          ny,
          key,
          invSum: a.invMass + (b ? b.invMass : 0),
          jn: previous?.jn ?? 0,
          jt: previous?.jt ?? 0,
        });
      };

      for (const body of currentBodies) {
        if (body.kinematic) continue;
        if (body.y + body.h > boardHeight) addContact(body, null, 0, -1, `${body.id}|floor`);
        if (body.x < 0) addContact(body, null, 1, 0, `${body.id}|left`);
        if (body.x + body.w > width) addContact(body, null, -1, 0, `${body.id}|right`);
      }

      for (let i = 0; i < currentBodies.length; i++) {
        for (let j = i + 1; j < currentBodies.length; j++) {
          const a = currentBodies[i]!;
          const b = currentBodies[j]!;
          const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (overlapX <= 0 || overlapY <= 0 || a.invMass + b.invMass === 0) continue;
          const yAxis = overlapY <= overlapX;
          const direction = yAxis
            ? a.y + a.h / 2 < b.y + b.h / 2
              ? -1
              : 1
            : a.x + a.w / 2 < b.x + b.w / 2
              ? -1
              : 1;
          addContact(
            a,
            b,
            yAxis ? 0 : direction,
            yAxis ? direction : 0,
            `${a.id}|${b.id}|${yAxis ? 'y' : 'x'}|${direction}`
          );
        }
      }

      const applyImpulse = (contact: Manifold, normal: number, tangent: number) => {
        const impulseX = contact.nx * normal - contact.ny * tangent;
        const impulseY = contact.ny * normal + contact.nx * tangent;
        if (!contact.a.kinematic) {
          contact.a.vx += impulseX * contact.a.invMass;
          contact.a.vy += impulseY * contact.a.invMass;
        }
        if (contact.b && !contact.b.kinematic) {
          contact.b.vx -= impulseX * contact.b.invMass;
          contact.b.vy -= impulseY * contact.b.invMass;
        }
      };

      for (const contact of manifolds) {
        if (contact.jn !== 0 || contact.jt !== 0) {
          applyImpulse(contact, contact.jn, contact.jt);
        }
      }

      for (let iteration = 0; iteration < VEL_ITERATIONS; iteration++) {
        for (const contact of manifolds) {
          if (contact.invSum === 0) continue;
          const { a, b, nx, ny } = contact;
          const bVx = b?.vx ?? 0;
          const bVy = b?.vy ?? 0;
          const normalSpeed = (a.vx - bVx) * nx + (a.vy - bVy) * ny;
          const oldNormal = contact.jn;
          contact.jn = Math.max(0, oldNormal - normalSpeed / contact.invSum);
          const tangentSpeed = (a.vx - bVx) * -ny + (a.vy - bVy) * nx;
          const maxFriction = FRICTION * contact.jn;
          const oldTangent = contact.jt;
          contact.jt = Math.max(
            -maxFriction,
            Math.min(maxFriction, oldTangent - tangentSpeed / contact.invSum)
          );
          applyImpulse(contact, contact.jn - oldNormal, contact.jt - oldTangent);
        }
      }

      for (const contact of manifolds) {
        cache.set(contact.key, { jn: contact.jn, jt: contact.jt });
      }
      if (cache.size > 512) {
        const activeKeys = new Set(manifolds.map((contact) => contact.key));
        for (const key of cache.keys()) {
          if (!activeKeys.has(key)) cache.delete(key);
        }
      }

      for (const body of currentBodies) {
        if (!body.kinematic) {
          body.x += body.vx * dt;
          body.y += body.vy * dt;
        }
      }

      let worstOverlap = 0;
      for (let iteration = 0; iteration < POS_ITERATIONS; iteration++) {
        for (const contact of manifolds) {
          if (contact.invSum === 0) continue;
          const { a, b, nx, ny } = contact;
          let penetration: number;
          if (!b) {
            penetration =
              nx === 0
                ? a.y + a.h - boardHeight
                : nx > 0
                  ? -a.x
                  : a.x + a.w - width;
          } else {
            const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
            const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
            if (overlapX <= 0 || overlapY <= 0) continue;
            penetration = ny === 0 ? overlapX : overlapY;
          }
          if (iteration === 0) worstOverlap = Math.max(worstOverlap, penetration);
          if (penetration <= SLOP) continue;
          const correction = (POS_PERCENT * (penetration - SLOP)) / contact.invSum;
          if (!a.kinematic) {
            a.x += nx * correction * a.invMass;
            a.y += ny * correction * a.invMass;
          }
          if (b && !b.kinematic) {
            b.x -= nx * correction * b.invMass;
            b.y -= ny * correction * b.invMass;
          }
        }
      }

      deepOverlap.current = worstOverlap > SLOP * 4;
      return manifolds.length;
    },
    [bounds]
  );

  const render = useCallback(() => {
    for (const body of bodies.current) {
      const element = elements.current.get(body.id);
      if (element) element.style.transform = `translate3d(${body.x}px, ${body.y}px, 0)`;
    }
  }, []);

  const settleInstant = useCallback(() => {
    for (let i = 0; i < 1200; i++) {
      step(SUBSTEP);
      const moving = bodies.current.some(
        (body) => !body.kinematic && (Math.abs(body.vx) > SLEEP_SPEED || Math.abs(body.vy) > SLEEP_SPEED)
      );
      if (!moving && i > 10) break;
    }
    render();
  }, [step, render]);

  const loop = useCallback(() => {
    let last = performance.now();
    const frame = (now: number) => {
      const elapsed = Math.max(0, Math.min(0.033, (now - last) / 1000));
      last = now;
      let contacts = 0;
      let accumulator = elapsed;
      while (accumulator > 0) {
        const dt = Math.min(SUBSTEP, accumulator);
        contacts = step(dt);
        accumulator -= dt;
      }
      render();
      if (contacts !== lastContacts.current) {
        lastContacts.current = contacts;
        onContactsRef.current?.(contacts);
      }
      const moving =
        drag.current !== null ||
        deepOverlap.current ||
        bodies.current.some(
          (body) => Math.abs(body.vx) > SLEEP_SPEED || Math.abs(body.vy) > SLEEP_SPEED
        );
      stillFrames.current = moving ? 0 : stillFrames.current + 1;
      if (stillFrames.current > SLEEP_FRAMES) {
        running.current = false;
        setState('idle');
        return;
      }
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }, [step, render]);

  const wake = useCallback(() => {
    stillFrames.current = 0;
    if (reduced) {
      settleInstant();
      setState(drag.current ? 'dragging' : 'idle');
      return;
    }
    if (!running.current) {
      running.current = true;
      setState(drag.current ? 'dragging' : 'settling');
      loop();
    }
  }, [loop, reduced, settleInstant]);

  useEffect(() => {
    const { w: width, h: boardHeight } = bounds();
    const seeded: Body[] = [];
    let cursor = 16;
    let rowFloor = boardHeight;
    let rowHeight = 0;

    for (const spec of initialBodies) {
      const auto = spec.x === undefined;
      if (auto && cursor + spec.w > width - 8 && cursor > 16) {
        rowFloor -= rowHeight;
        cursor = 16;
        rowHeight = 0;
      }
      const id = nextId.current++;
      seeded.push({
        ...spec,
        id,
        x: spec.x ?? Math.min(cursor, Math.max(0, width - spec.w - 8)),
        y: spec.y ?? rowFloor - spec.h,
        vx: 0,
        vy: 0,
        invMass: 1 / ((spec.w * spec.h) / 1000),
        kinematic: false,
      });
      if (auto) {
        cursor += spec.w + 14;
        rowHeight = Math.max(rowHeight, spec.h);
      }
    }

    bodies.current = seeded;
    setIds(seeded.map((body) => body.id));
    if (!startAsleep) {
      requestAnimationFrame(() => {
        render();
        wake();
      });
    } else {
      requestAnimationFrame(render);
    }
    return () => cancelAnimationFrame(raf.current);
    // The sandbox seeds its initial bodies once when mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const spawned = useRef(0);
  useEffect(() => {
    if (spawnCount <= spawned.current) return;
    const { w: width } = bounds();
    for (; spawned.current < spawnCount; spawned.current++) {
      const id = nextId.current++;
      const w = 40 + ((id * 37) % 50);
      const h = 32 + ((id * 53) % 46);
      bodies.current.push({
        id,
        x: width / 2 - w / 2 + (((id * 91) % 120) - 60),
        y: -h - 4,
        w,
        h,
        vx: 0,
        vy: 60,
        invMass: 1 / ((w * h) / 1000),
        kinematic: false,
        label: `OBJ-${String(id + 1).padStart(2, '0')}`,
      });
    }
    setIds(bodies.current.map((body) => body.id));
    wake();
  }, [spawnCount, wake, bounds]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).closest('[data-heft-id]') as HTMLDivElement | null;
    wake();
    if (!target) return;
    event.preventDefault();
    const id = Number(target.dataset.heftId);
    const body = bodies.current.find((item) => item.id === id);
    const rect = container.current!.getBoundingClientRect();
    if (!body) return;
    body.kinematic = true;
    body.invMass = 0;
    const pointerX = event.clientX - rect.left;
    const pointerY = event.clientY - rect.top;
    drag.current = {
      id,
      dx: pointerX - body.x,
      dy: pointerY - body.y,
      tx: new VelocityTracker(),
      ty: new VelocityTracker(),
      targetX: body.x,
      targetY: body.y,
    };
    drag.current.tx.push(body.x);
    drag.current.ty.push(body.y);
    setState('dragging');
    target.classList.add('z-heft-contact');
    event.currentTarget.setPointerCapture(event.pointerId);
    container.current?.classList.add('z-heft-grabbing');
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const activeDrag = drag.current;
    if (!activeDrag) return;
    const rect = container.current!.getBoundingClientRect();
    const { w: width, h: boardHeight } = bounds();
    const body = bodies.current.find((item) => item.id === activeDrag.id);
    if (!body) return;
    activeDrag.targetX = Math.max(0, Math.min(width - body.w, event.clientX - rect.left - activeDrag.dx));
    activeDrag.targetY = Math.max(-body.h, Math.min(boardHeight - body.h, event.clientY - rect.top - activeDrag.dy));
    activeDrag.tx.push(activeDrag.targetX);
    activeDrag.ty.push(activeDrag.targetY);
    if (reduced) settleInstant();
    else wake();
  };

  const onPointerUp = () => {
    const activeDrag = drag.current;
    if (!activeDrag) return;
    const body = bodies.current.find((item) => item.id === activeDrag.id);
    if (body) {
      body.kinematic = false;
      body.invMass = 1 / ((body.w * body.h) / 1000);
      body.vx = activeDrag.tx.read();
      body.vy = activeDrag.ty.read();
      elements.current.get(body.id)?.classList.remove('z-heft-contact');
    }
    drag.current = null;
    container.current?.classList.remove('z-heft-grabbing');
    setState(reduced ? 'idle' : 'settling');
    wake();
  };

  return (
    <div
      ref={container}
      className="z-heft"
      data-state={state}
      role="group"
      aria-label={label}
      style={{ height }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {ids.map((id) => {
        const body = bodies.current.find((item) => item.id === id);
        if (!body) return null;
        return (
          <div
            key={id}
            ref={(element) => {
              if (element) elements.current.set(id, element);
              else elements.current.delete(id);
            }}
            data-heft-id={id}
            className="z-heft-box"
            style={{
              width: body.w,
              height: body.h,
              transform: `translate3d(${body.x}px, ${body.y}px, 0)`,
              fontSize: body.fontSize,
            }}
          >
            {body.label ? <span className="z-heft-label">{body.label}</span> : null}
          </div>
        );
      })}
    </div>
  );
}

interface PlaygroundPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function PlaygroundPage({ onNavigate }: PlaygroundPageProps) {
  const [spawnCount, setSpawnCount] = useState(0);
  const [sceneKey, setSceneKey] = useState(0);
  const [contacts, setContacts] = useState(0);

  const reset = () => {
    setSpawnCount(0);
    setContacts(0);
    setSceneKey((key) => key + 1);
  };

  return (
    <div className="playground-page">
      <header className="playground-header">
        <div className="playground-header-inner">
          <BrandLogo onClick={() => onNavigate('landing')} />
          <nav className="playground-nav" aria-label="Primary">
            <button type="button" onClick={() => onNavigate('team')}>Team</button>
            <button type="button" aria-current="page">Playground</button>
          </nav>
          <div className="playground-header-actions">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="pg-btn pg-btn-secondary px-3.5 h-9"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Home
            </button>
          </div>
        </div>
      </header>

      <main className="playground-main">
        <section className="playground-intro" aria-labelledby="playground-title">
          <p className="playground-eyebrow">// INTERACTIVE SANDBOX</p>
          <h1 id="playground-title">Playground</h1>
          <p>Move the blocks around. They bump, stack, and settle with realistic physics.</p>
        </section>

        <section className="playground-board-card" aria-label="Physics playground">
          <div className="playground-toolbar">
            <div className="playground-board-caption">
              <span className="playground-live-dot" />
              <span>OBJECT FIELD</span>
              <span className="playground-contact-count">{contacts} contacts</span>
            </div>
            <div className="playground-controls">
              <button
                type="button"
                className="pg-btn pg-btn-secondary playground-control"
                onClick={() => setSpawnCount((count) => count + 1)}
              >
                <Plus size={15} aria-hidden="true" />
                Drop a block
              </button>
              <button
                type="button"
                className="pg-btn pg-btn-ghost playground-control"
                onClick={reset}
              >
                <RotateCcw size={15} aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          <Heft
            key={sceneKey}
            initialBodies={INITIAL_BODIES}
            startAsleep
            spawnCount={spawnCount}
            onContacts={setContacts}
          />

          <div className="playground-hint">
            <span>DRAG</span>
            <span>Grab any block to move it. Release to let gravity take over.</span>
          </div>
        </section>
      </main>
    </div>
  );
}

export default PlaygroundPage;
