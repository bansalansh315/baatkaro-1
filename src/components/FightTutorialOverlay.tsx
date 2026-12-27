import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, FastForward } from 'lucide-react';
import type { DeviceMode } from '../game/deviceMode';
import {
  getTutorialStepCopy,
  TUTORIAL_STEP_ORDER,
  type TutorialState,
  type TutorialTargetTestId,
} from '../game/tutorialState';

interface FightTutorialOverlayProps {
  tutorial: TutorialState;
  deviceMode: DeviceMode | null;
  completionToastVisible: boolean;
  hiddenForCutscene: boolean;
  onSkip: () => void;
}

interface SpotlightHole {
  id: string;
  shape: 'circle' | 'rect';
  cx: number;
  cy: number;
  r: number;
  x: number;
  y: number;
  width: number;
  height: number;
  isReady: boolean;
}

interface MeasuredLayout {
  vw: number;
  vh: number;
  holes: SpotlightHole[];
}

/**
 * Bold crisp vector arcade hand pointing down-right toward its origin (tip at ~8,8).
 * Guarantees identical sharp rendering across Android, iOS, desktop, and Smart TVs.
 */
function PointingHandSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      {/* White gloved pointing hand aimed toward top-left tip (pointing cleanly onto button) */}
      <g filter="drop-shadow(0 4px 6px rgba(0,0,0,0.65))">
        {/* Hand silhouette pointing diagonally up-left toward (10, 8) */}
        <path
          d="M14.5 11.2c-2.6 1.8-2.3 5.5-.1 8.4l10.2 13.5-4.3 2.5c-3 1.8-4.1 5.6-2.3 8.5 1.8 2.9 5.5 3.6 8.3 2l4.8-2.8c4.4 5.7 11.4 9.5 18.2 7.2 7.1-2.4 10.6-10.3 7.6-18.3l-4.5-11.8c-1.1-3-4.3-4.6-7.3-3.6l-1.5.5-1.1-2.6c-1.3-3-4.6-4.4-7.6-3.2l-1.8.7-9.8-13.2c-2.2-2.9-6.2-3.8-8.8-2z"
          fill="#ffffff"
          stroke="#140b04"
          strokeWidth="3.6"
          strokeLinejoin="round"
        />
        {/* Subtle shading crease */}
        <path
          d="M27 33.5c2.2 3.1 4.9 6 7.5 8.1M39.5 22.8l3.1 7.6M32 25.5l2.8 6.8"
          stroke="#cbd5e1"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Arcade gold wristband cuff accent */}
        <path
          d="M42.5 47.4l11.6-4.3c1.6 3.5.3 7.6-3.3 9-3.6 1.3-7.3-.9-8.3-4.7z"
          fill="#facc15"
          stroke="#140b04"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/**
 * Animated thumb-push silhouette angled downward onto a joystick for swipe/slide gestures.
 */
function JoystickHandSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      <g filter="drop-shadow(0 4px 6px rgba(0,0,0,0.7))">
        {/* Crisp upward-pointing touch finger */}
        <path
          d="M25.5 10c0-3.3 2.7-6 6-6s6 2.7 6 6v17.2h2.2c2.8 0 5.1 2.3 5.1 5.1v1.4h1.3c2.7 0 4.9 2.2 4.9 4.9v6.2c0 8.2-6.1 14.8-14.5 14.8h-5.8c-6.8 0-12.5-4.3-14.7-10.6l-3.9-10.9c-1.1-3.1.5-6.6 3.6-7.7 2.8-1 5.9.3 7.2 2.9l2.6 5.2V10z"
          fill="#ffffff"
          stroke="#140b04"
          strokeWidth="3.6"
          strokeLinejoin="round"
        />
        <path
          d="M31.5 10.5c1.7 0 3 1.3 3 3v3.5h-6v-3.5c0-1.7 1.3-3 3-3z"
          fill="#fde047"
          stroke="#140b04"
          strokeWidth="1.8"
        />
        <path
          d="M37.5 29v10M44.5 34.5v8"
          stroke="#cbd5e1"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function KeyCapBadge({
  label,
  tone = 'amber',
  isTv = false,
  done = false,
  pulse = true,
  size = 'md',
}: {
  label: string;
  tone?: 'amber' | 'sky' | 'emerald' | 'violet' | 'gold';
  isTv?: boolean;
  done?: boolean;
  pulse?: boolean;
  size?: 'sm' | 'md' | 'wide';
}) {
  const palette = done
    ? 'border-[#4ade80] bg-[#14532d] text-[#dcfce7] shadow-[0_4px_0_#052e16,0_0_18px_rgba(74,222,128,0.55)]'
    : tone === 'gold'
      ? 'border-[#fef9c3] bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#eab308] text-[#1c1004] shadow-[0_4px_0_#854d0e,0_0_24px_rgba(250,204,21,0.85)]'
      : tone === 'sky'
        ? 'border-sky-200 bg-gradient-to-b from-sky-300 to-sky-500 text-[#082f49] shadow-[0_4px_0_#0c4a6e,0_0_18px_rgba(56,189,248,0.6)]'
        : tone === 'emerald'
          ? 'border-emerald-200 bg-gradient-to-b from-emerald-300 to-emerald-500 text-[#052e16] shadow-[0_4px_0_#064e3b,0_0_18px_rgba(52,211,153,0.6)]'
          : tone === 'violet'
            ? 'border-violet-200 bg-gradient-to-b from-violet-300 to-purple-500 text-[#1e1b4b] shadow-[0_4px_0_#3b0764,0_0_20px_rgba(168,85,247,0.68)]'
            : 'border-amber-200 bg-gradient-to-b from-[#fef3c7] via-[#fbbf24] to-[#f59e0b] text-[#1c1004] shadow-[0_4px_0_#78350f,0_0_20px_rgba(245,158,11,0.68)]';

  const shape = isTv ? 'rounded-full' : 'rounded-lg';
  const sizing =
    size === 'wide'
      ? 'min-w-[5.25rem] px-3 h-9 text-xs tracking-[0.14em]'
      : size === 'sm'
        ? 'min-w-[2.1rem] px-1.5 h-8 text-xs'
        : 'min-w-[2.5rem] px-2 h-10 text-sm';

  return (
    <span
      className={`inline-flex items-center justify-center gap-0.5 border-2 font-mono-num font-black leading-none ${shape} ${sizing} ${palette} ${
        pulse && !done ? 'tutorial-key-press' : ''
      }`}
    >
      {done && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}

function getButtonTone(id: string): 'amber' | 'sky' | 'emerald' | 'violet' | 'gold' {
  switch (id) {
    case 'btn-kick':
      return 'sky';
    case 'btn-grab':
      return 'emerald';
    case 'btn-signature':
      return 'violet';
    case 'btn-super':
      return 'gold';
    default:
      return 'amber';
  }
}

export function FightTutorialOverlay({
  tutorial,
  deviceMode,
  completionToastVisible,
  hiddenForCutscene,
  onSkip,
}: FightTutorialOverlayProps) {
  const maskId = useId().replace(/:/g, '');
  const mode: DeviceMode = deviceMode ?? 'pc';
  const isMobile = mode === 'mobile';
  const isTv = mode === 'tv';
  const isMovementStep = tutorial.step === 'move' || tutorial.step === 'jump';
  const showKeyMoveDock = !isMobile && isMovementStep;

  const dockRef = useRef<HTMLDivElement | null>(null);
  const [joystickActive, setJoystickActive] = useState(false);
  const [layout, setLayout] = useState<MeasuredLayout>({ vw: 0, vh: 0, holes: [] });

  const active = tutorial.active && tutorial.step !== 'complete' && !hiddenForCutscene;
  const copy = getTutorialStepCopy(tutorial.step, deviceMode);

  const measureTargets = useCallback(() => {
    if (typeof window === 'undefined' || !active) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const holes: SpotlightHole[] = [];

    for (const targetId of copy.targetTestIds as readonly TutorialTargetTestId[]) {
      const el = document.querySelector(`[data-testid="${targetId}"]`);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) continue;
      const isJoy = targetId === 'virtual-joystick';
      const pad = isJoy ? 22 : 9;
      const isReady = targetId !== 'btn-signature' || el.getAttribute('data-ready') !== 'false';
      holes.push({
        id: targetId,
        shape: 'circle',
        cx: rect.left + rect.width / 2,
        cy: rect.top + rect.height / 2,
        r: Math.max(rect.width, rect.height) / 2 + pad,
        x: rect.left - pad,
        y: rect.top - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
        isReady,
      });
    }

    setLayout({ vw, vh, holes });
  }, [active, copy.targetTestIds]);

  useEffect(() => {
    if (!active) {
      setJoystickActive(false);
      return;
    }

    measureTargets();
    const raf1 = window.requestAnimationFrame(() => {
      measureTargets();
      window.requestAnimationFrame(measureTargets);
    });
    const timer = window.setTimeout(measureTargets, 240);
    window.addEventListener('resize', measureTargets);

    // Watch joystick active attribute so dragging fades the dim backdrop smoothly.
    let observer: MutationObserver | null = null;
    if (isMobile && isMovementStep) {
      const joyEl = document.querySelector('[data-testid="virtual-joystick"]');
      if (joyEl) {
        const sync = () => {
          setJoystickActive(joyEl.getAttribute('data-active') === 'true');
        };
        sync();
        observer = new MutationObserver(sync);
        observer.observe(joyEl, { attributes: true, attributeFilter: ['data-active'] });
      }
    } else {
      setJoystickActive(false);
    }

    // Watch btn-signature data-ready changes during step 5 so the pointing hand shifts cleanly.
    let sigObserver: MutationObserver | null = null;
    if (tutorial.step === 'special_grab') {
      const sigEl = document.querySelector('[data-testid="btn-signature"]');
      if (sigEl) {
        sigObserver = new MutationObserver(measureTargets);
        sigObserver.observe(sigEl, { attributes: true, attributeFilter: ['data-ready'] });
      }
    }

    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(timer);
      window.removeEventListener('resize', measureTargets);
      observer?.disconnect();
      sigObserver?.disconnect();
    };
  }, [active, isMobile, isMovementStep, measureTargets, tutorial.step]);

  if (completionToastVisible) {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid="tutorial-complete-banner"
        className="pointer-events-none fixed top-[4.25rem] left-1/2 z-[38] -translate-x-1/2 sm:top-[5.95rem]"
      >
        <div className="arcade-glass flex items-center gap-2 rounded-xl !border-[#4ade80]/75 px-4 py-1.5 font-display text-sm font-bold uppercase tracking-wider text-[#dcfce7] sm:text-base">
          <Check className="h-4 w-4 text-[#4ade80]" aria-hidden="true" />
          <span>READY! FIGHT ON!</span>
        </div>
      </div>
    );
  }

  if (!active) {
    return null;
  }

  // On Mobile special_grab, point the animated thumb at whichever button is ready (prefer Signature).
  const primaryMobileTarget =
    tutorial.step === 'special_grab'
      ? (layout.holes.find((h) => h.id === 'btn-signature' && h.isReady) ??
          layout.holes.find((h) => h.id === 'btn-grab') ??
          layout.holes[0] ??
          null)
      : (layout.holes[0] ?? null);

  const dimOpacity = joystickActive ? 0.12 : isMobile ? 0.56 : 0.48;
  const hasHoles = layout.vw > 0 && layout.vh > 0 && layout.holes.length > 0;

  return (
    <div
      data-testid="fight-tutorial-overlay"
      data-step={tutorial.step}
      data-device-guide={mode}
      className="pointer-events-none fixed inset-0 z-[34]"
    >
      {/* =================================================================
          HIGH-CONTRAST SVG SPOTLIGHT CUTOUT MASK (NON-BLOCKING)
          ================================================================= */}
      {hasHoles && (
        <svg
          data-testid="tutorial-spotlight-mask"
          aria-hidden="true"
          width={layout.vw}
          height={layout.vh}
          viewBox={`0 0 ${layout.vw} ${layout.vh}`}
          className="tutorial-spotlight-svg pointer-events-none fixed inset-0 z-[34] transition-opacity duration-200"
          style={{ opacity: joystickActive ? 0.18 : 1 }}
        >
          <defs>
            <mask id={`tut-mask-${maskId}`}>
              <rect x="0" y="0" width={layout.vw} height={layout.vh} fill="white" />
              {layout.holes.map((hole) =>
                hole.shape === 'circle' ? (
                  <circle
                    key={hole.id}
                    cx={hole.cx}
                    cy={hole.cy}
                    r={hole.r}
                    fill="black"
                  />
                ) : (
                  <rect
                    key={hole.id}
                    x={hole.x}
                    y={hole.y}
                    width={hole.width}
                    height={hole.height}
                    rx={20}
                    ry={20}
                    fill="black"
                  />
                ),
              )}
            </mask>
          </defs>

          <rect
            x="0"
            y="0"
            width={layout.vw}
            height={layout.vh}
            fill={`rgba(4, 7, 16, ${dimOpacity})`}
            mask={`url(#tut-mask-${maskId})`}
          />

          {/* Crisp glowing halo rim around each spotlight hole */}
          {layout.holes.map((hole) =>
            hole.shape === 'circle' ? (
              <circle
                key={`ring-${hole.id}`}
                cx={hole.cx}
                cy={hole.cy}
                r={hole.r}
                fill="none"
                stroke="#fde047"
                strokeWidth="3.5"
                strokeOpacity={hole.isReady ? 0.92 : 0.45}
                className="tutorial-spotlight-ring"
              />
            ) : (
              <rect
                key={`ring-${hole.id}`}
                x={hole.x}
                y={hole.y}
                width={hole.width}
                height={hole.height}
                rx={20}
                ry={20}
                fill="none"
                stroke="#fde047"
                strokeWidth="3.5"
                strokeOpacity={0.92}
                className="tutorial-spotlight-ring"
              />
            ),
          )}
        </svg>
      )}

      {/* =================================================================
          MOBILE: ANIMATED THUMB / HAND POINTER RIGHT ON THE SPOTLIGHT TARGET
          ================================================================= */}
      {isMobile && !joystickActive && primaryMobileTarget && (
        <div
          data-testid="tutorial-thumb-pointer"
          data-gesture={copy.gestureType}
          aria-hidden="true"
          className="pointer-events-none fixed z-[36]"
          style={{
            left: `${primaryMobileTarget.cx}px`,
            top: `${primaryMobileTarget.cy}px`,
          }}
        >
          {copy.gestureType === 'slide_lr' && (
            <div className="relative -translate-x-1/2 -translate-y-1/2">
              <div className="pointer-events-none absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-16 text-[#fde047] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                <ChevronLeft className="tutorial-arrow-pulse-l h-9 w-9 stroke-[3.5]" />
                <ChevronRight className="tutorial-arrow-pulse-r h-9 w-9 stroke-[3.5]" />
              </div>
              <div className="tutorial-thumb-slide-lr translate-y-6">
                <JoystickHandSvg className="h-14 w-14 sm:h-16 sm:w-16" />
              </div>
            </div>
          )}

          {copy.gestureType === 'swipe_up' && (
            <div className="relative -translate-x-1/2 -translate-y-1/2">
              <div className="pointer-events-none absolute -top-14 left-1/2 flex -translate-x-1/2 flex-col items-center text-[#fde047] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                <ChevronUp className="tutorial-arrow-pulse-u h-10 w-10 stroke-[3.5]" />
              </div>
              <div className="tutorial-thumb-swipe-up translate-y-6">
                <JoystickHandSvg className="h-14 w-14 sm:h-16 sm:w-16" />
              </div>
            </div>
          )}

          {copy.gestureType === 'tap' && (
            <div className="relative">
              {/* Concentric golden tap ripple directly over button center */}
              <span className="tutorial-tap-ripple absolute top-0 left-0 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#fde047]" />
              {/* Pointing hand angled cleanly from above-right? No: tip aimed up-left toward center -> anchor below-right so tip hits center! */}
              <div
                className="tutorial-thumb-tap -translate-x-2 -translate-y-2"
                style={{ transformOrigin: '10px 8px' }}
              >
                <PointingHandSvg className="h-14 w-14 sm:h-16 sm:w-16" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================
          PC & TV: FLOATING KEYCAP / REMOTE BUTTON BADGES ABOVE TARGET BUTTONS
          ================================================================= */}
      {!isMobile && !showKeyMoveDock && layout.holes.length > 0 && (
        <div
          data-testid="tutorial-device-prompt"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[36]"
        >
          {layout.holes.map((hole, idx) => {
            const label =
              hole.id === 'btn-punch' && isTv
                ? 'OK'
                : copy.keyBadges[idx] ?? copy.keyBadges[0] ?? '';
            const altLabel = hole.id === 'btn-punch' && isTv ? '5' : null;
            const tone = getButtonTone(hole.id);
            const faded = !hole.isReady;
            const placeLeft = hole.id === 'btn-punch';
            const badgeTop = placeLeft ? hole.cy : Math.max(84, hole.cy - hole.r - 48);
            const badgeLeft = placeLeft
              ? Math.max(60, hole.cx - hole.r - 12)
              : Math.min(layout.vw - 44, Math.max(44, hole.cx));
            return (
              <div
                key={`badge-${hole.id}`}
                data-testid={`tutorial-badge-${hole.id}`}
                className={`fixed flex items-center gap-1 transition-opacity ${
                  placeLeft ? '-translate-x-full -translate-y-1/2 flex-row' : '-translate-x-1/2 flex-col gap-0.5'
                } ${faded ? 'opacity-55' : 'opacity-100'}`}
                style={{
                  left: `${badgeLeft}px`,
                  top: `${badgeTop}px`,
                }}
              >
                <div className="flex items-center gap-1">
                  <KeyCapBadge
                    label={label}
                    tone={tone}
                    isTv={isTv}
                    pulse={!faded}
                  />
                  {altLabel && (
                    <KeyCapBadge
                      label={altLabel}
                      tone={tone}
                      isTv={true}
                      size="sm"
                      pulse={!faded}
                    />
                  )}
                </div>
                {placeLeft ? (
                  <ChevronRight className="tutorial-arrow-pulse-r h-5 w-5 text-[#fde047] stroke-[3.5] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]" />
                ) : (
                  <ChevronDown className="tutorial-arrow-bounce-d h-5 w-5 text-[#fde047] stroke-[3.5] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]" />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* =================================================================
          PC & TV: KEYCAP / REMOTE D-PAD PROMPT FLOATING ABOVE THE LIVE JOYSTICK
          ================================================================= */}
      {showKeyMoveDock && (() => {
        const joyHole = layout.holes.find((h) => h.id === 'virtual-joystick');
        const dockStyle = joyHole
          ? {
              left: `${Math.max(18, Math.round(joyHole.cx - joyHole.r))}px`,
              bottom: `${Math.max(210, layout.vh - (joyHole.cy - joyHole.r) + 12)}px`,
            }
          : undefined;
        return (
          <div
            ref={dockRef}
            data-testid="tutorial-movement-dock"
            aria-hidden="true"
            className="tutorial-movement-dock pointer-events-none fixed bottom-[16.25rem] left-6 z-[36] flex flex-col items-center gap-1.5 rounded-2xl border-2 border-[#fde047]/80 bg-[#0b101d]/88 px-3.5 py-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.65)] backdrop-blur-sm"
            style={dockStyle}
          >
            {tutorial.step === 'move' && (
              <>
                <div className="flex items-center gap-2.5">
                  <div className="flex flex-col items-center gap-0.5">
                    <ChevronLeft
                      className={`h-4 w-4 stroke-[3.5] ${
                        tutorial.movedLeft ? 'text-[#4ade80]' : 'tutorial-arrow-pulse-l text-[#fde047]'
                      }`}
                    />
                    <KeyCapBadge
                      label={isTv ? '4' : 'A'}
                      isTv={isTv}
                      done={tutorial.movedLeft}
                      pulse={!tutorial.movedLeft}
                      size="sm"
                    />
                  </div>
                  <span className="font-display text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/75">
                    {isTv ? '◀ / ▶' : '← / →'}
                  </span>
                  <div className="flex flex-col items-center gap-0.5">
                    <ChevronRight
                      className={`h-4 w-4 stroke-[3.5] ${
                        tutorial.movedRight ? 'text-[#4ade80]' : 'tutorial-arrow-pulse-r text-[#fde047]'
                      }`}
                    />
                    <KeyCapBadge
                      label={isTv ? '6' : 'D'}
                      isTv={isTv}
                      done={tutorial.movedRight}
                      pulse={!tutorial.movedRight}
                      size="sm"
                    />
                  </div>
                </div>
                <div className="text-[9px] font-black uppercase tracking-[0.16em] text-[#ffe3a0]/90">
                  {isTv ? 'REMOTE D-PAD' : 'OR ARROW KEYS'}
                </div>
              </>
            )}

            {tutorial.step === 'jump' && (
              <>
                <ChevronUp className="tutorial-arrow-pulse-u h-6 w-6 stroke-[3.5] text-[#fde047]" />
                <div className="flex items-center gap-1.5">
                  <KeyCapBadge label={isTv ? '2' : 'W'} isTv={isTv} size="sm" />
                  {!isTv && (
                    <>
                      <span className="text-[10px] font-extrabold text-white/60">/</span>
                      <KeyCapBadge label="↑" isTv={false} size="sm" />
                    </>
                  )}
                </div>
                <KeyCapBadge
                  label={isTv ? '▲ UP' : 'SPACE'}
                  isTv={isTv}
                  size="wide"
                />
              </>
            )}
            <ChevronDown className="tutorial-arrow-bounce-d -mb-1 h-4 w-4 text-[#fde047] stroke-[3.5]" />
          </div>
        );
      })()}

      {/* =================================================================
          ULTRA-COMPACT TOP STEP PILL (NO VERBOSE TEXT) + SKIP BUTTON
          ================================================================= */}
      <div className="tutorial-overlay-wrap pointer-events-none fixed inset-x-0 top-[4.15rem] z-[38] flex justify-center px-3 sm:top-[5.85rem]">
        <div className="tutorial-overlay-card arcade-glass-accent pointer-events-auto flex items-center gap-2 rounded-full px-3 py-1 text-white shadow-[0_6px_22px_rgba(0,0,0,0.6)]">
          {/* Progress Pips */}
          <div className="flex items-center gap-1">
            <span className="rounded-full bg-[#dc2626] px-1.5 py-0.5 font-mono-num text-[10px] font-black leading-none text-white">
              {copy.stepNumber}/{copy.totalSteps}
            </span>
            <div className="hidden items-center gap-0.5 sm:flex" aria-hidden="true">
              {TUTORIAL_STEP_ORDER.map((stepId, idx) => {
                const done = idx + 1 < copy.stepNumber;
                const current = stepId === tutorial.step;
                return (
                  <span
                    key={stepId}
                    className={`h-1.5 w-2.5 rounded-full transition-colors ${
                      done ? 'bg-[#4ade80]' : current ? 'bg-[var(--theme-primary)]' : 'bg-white/25'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Crisp 1–2 Word Action Label */}
          <span
            data-testid="tutorial-step-title"
            className="tutorial-step-title font-display text-sm font-black uppercase leading-none tracking-wider text-[#fde047] sm:text-base"
          >
            {copy.shortLabel}
          </span>

          {/* Step 1 Inline Left / Right Check Icons */}
          {tutorial.step === 'move' && (
            <div className="flex items-center gap-1 text-[10px] font-black">
              <span
                data-testid="tutorial-check-left"
                className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 leading-none ${
                  tutorial.movedLeft
                    ? 'border-[#4ade80] bg-[#14532d]/90 text-[#bbf7d0]'
                    : 'border-white/25 bg-black/50 text-white/75'
                }`}
              >
                {tutorial.movedLeft ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : '←'}
              </span>
              <span
                data-testid="tutorial-check-right"
                className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 leading-none ${
                  tutorial.movedRight
                    ? 'border-[#4ade80] bg-[#14532d]/90 text-[#bbf7d0]'
                    : 'border-white/25 bg-black/50 text-white/75'
                }`}
              >
                {tutorial.movedRight ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : '→'}
              </span>
            </div>
          )}

          {/* Ultra-Compact Key / Gesture Chip */}
          <span
            data-testid="tutorial-control-hint"
            className="tutorial-control-pill rounded-full border border-[#fde047]/65 bg-black/70 px-2 py-0.5 font-mono-num text-[10px] font-black leading-none tracking-wide text-[#fef08a] sm:text-[11px]"
          >
            {copy.compactHint}
          </span>

          {/* Skip Button */}
          <button
            type="button"
            data-testid="skip-tutorial-btn"
            onClick={(e) => {
              e.stopPropagation();
              onSkip();
            }}
            className="arcade-glass-btn inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 font-display text-[10px] font-extrabold uppercase tracking-wider text-white/90 hover:text-[var(--theme-primary)] active:scale-[0.95] sm:text-[11px]"
          >
            <span>Skip</span>
            <FastForward className="h-2.5 w-2.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
