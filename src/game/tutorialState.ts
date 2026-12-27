import type { DeviceMode } from './deviceMode';
import type { FighterInput, MatchState } from './types';

export type TutorialStepId =
  | 'move'
  | 'jump'
  | 'punch'
  | 'kick'
  | 'special_grab'
  | 'super'
  | 'complete';

export type TutorialTelemetrySignal =
  | 'move_left'
  | 'move_right'
  | 'jump'
  | 'land_punch'
  | 'land_kick'
  | 'use_special_or_grab'
  | 'use_super';

export type TutorialMobileHighlight =
  | 'joystick'
  | 'punch'
  | 'kick'
  | 'special_grab'
  | 'super'
  | null;

export interface TutorialState {
  active: boolean;
  step: TutorialStepId;
  movedLeft: boolean;
  movedRight: boolean;
}

export type TutorialTargetTestId =
  | 'virtual-joystick'
  | 'btn-punch'
  | 'btn-kick'
  | 'btn-grab'
  | 'btn-signature'
  | 'btn-super';

export type TutorialGestureType = 'slide_lr' | 'swipe_up' | 'tap';

export interface TutorialStepCopy {
  stepNumber: number;
  totalSteps: number;
  title: string;
  shortLabel: string;
  instruction: string;
  controlHint: string;
  compactHint: string;
  mobileHighlight: TutorialMobileHighlight;
  targetTestIds: readonly TutorialTargetTestId[];
  gestureType: TutorialGestureType;
  keyBadges: readonly string[];
  secondaryKeyBadges?: readonly string[];
}

export const TUTORIAL_STEP_ORDER: readonly Exclude<TutorialStepId, 'complete'>[] = [
  'move',
  'jump',
  'punch',
  'kick',
  'special_grab',
  'super',
];

export function createInitialTutorialState(active: boolean): TutorialState {
  return {
    active,
    step: active ? 'move' : 'complete',
    movedLeft: false,
    movedRight: false,
  };
}

export function advanceTutorialState(
  state: TutorialState,
  signal: TutorialTelemetrySignal,
): TutorialState {
  if (!state.active || state.step === 'complete') {
    return state;
  }

  switch (state.step) {
    case 'move': {
      const movedLeft = state.movedLeft || signal === 'move_left';
      const movedRight = state.movedRight || signal === 'move_right';
      if (movedLeft && movedRight) {
        return {
          ...state,
          movedLeft: true,
          movedRight: true,
          step: 'jump',
        };
      }
      if (movedLeft !== state.movedLeft || movedRight !== state.movedRight) {
        return {
          ...state,
          movedLeft,
          movedRight,
        };
      }
      return state;
    }

    case 'jump':
      if (signal === 'jump') {
        return { ...state, step: 'punch' };
      }
      return state;

    case 'punch':
      if (signal === 'land_punch') {
        return { ...state, step: 'kick' };
      }
      return state;

    case 'kick':
      if (signal === 'land_kick') {
        return { ...state, step: 'special_grab' };
      }
      return state;

    case 'special_grab':
      if (signal === 'use_special_or_grab') {
        return { ...state, step: 'super' };
      }
      return state;

    case 'super':
      if (signal === 'use_super') {
        return {
          ...state,
          active: false,
          step: 'complete',
        };
      }
      return state;
  }
}

export function getTutorialStepCopy(
  step: TutorialStepId,
  deviceMode: DeviceMode | null,
): TutorialStepCopy {
  const mode: DeviceMode = deviceMode ?? 'pc';
  const totalSteps = TUTORIAL_STEP_ORDER.length;

  switch (step) {
    case 'move':
      return {
        stepNumber: 1,
        totalSteps,
        title: 'Move Left & Right',
        shortLabel: 'MOVE',
        instruction: 'Step left and right to control spacing in the arena.',
        controlHint:
          mode === 'tv'
            ? 'Press [4] or ← (Left) and [6] or → (Right)'
            : mode === 'mobile'
              ? 'Drag the glowing Joystick Left & Right'
              : 'Press [A / D] or [← / →]',
        compactHint:
          mode === 'tv' ? '◀ / ▶ · 4 / 6' : mode === 'mobile' ? '← DRAG →' : 'A / D',
        mobileHighlight: 'joystick',
        targetTestIds: mode === 'mobile' ? ['virtual-joystick'] : [],
        gestureType: 'slide_lr',
        keyBadges: mode === 'tv' ? ['4', '6'] : mode === 'mobile' ? [] : ['A', 'D'],
        secondaryKeyBadges: mode === 'tv' ? ['◀', '▶'] : mode === 'mobile' ? [] : ['←', '→'],
      };

    case 'jump':
      return {
        stepNumber: 2,
        totalSteps,
        title: 'Jump Over Danger',
        shortLabel: 'JUMP',
        instruction: 'Leap into the air to dodge low attacks and close distance.',
        controlHint:
          mode === 'tv'
            ? 'Press [2] or ↑ on your Remote'
            : mode === 'mobile'
              ? 'Push the Left Joystick UP to Jump'
              : 'Press [W], [↑], or [Space]',
        compactHint: mode === 'tv' ? '▲ · 2' : mode === 'mobile' ? '↑ UP' : 'W / SPACE',
        mobileHighlight: 'joystick',
        targetTestIds: mode === 'mobile' ? ['virtual-joystick'] : [],
        gestureType: 'swipe_up',
        keyBadges: mode === 'tv' ? ['2'] : mode === 'mobile' ? [] : ['W', 'SPACE'],
        secondaryKeyBadges: mode === 'tv' ? ['▲'] : mode === 'mobile' ? [] : ['↑'],
      };

    case 'punch':
      return {
        stepNumber: 3,
        totalSteps,
        title: 'Land a Punch',
        shortLabel: 'PUNCH',
        instruction: 'Step close to your opponent and strike with a fast punch.',
        controlHint:
          mode === 'tv'
            ? 'Press [5] or [OK / Enter] to Punch'
            : mode === 'mobile'
              ? 'Tap the golden PUNCH button'
              : 'Press [J] to Punch',
        compactHint: mode === 'tv' ? 'OK / 5' : mode === 'mobile' ? 'TAP' : 'J',
        mobileHighlight: 'punch',
        targetTestIds: ['btn-punch'],
        gestureType: 'tap',
        keyBadges: mode === 'tv' ? ['OK', '5'] : mode === 'mobile' ? [] : ['J'],
      };

    case 'kick':
      return {
        stepNumber: 4,
        totalSteps,
        title: 'Land a Kick',
        shortLabel: 'KICK',
        instruction: 'Hit your opponent with a longer-range heavy kick.',
        controlHint:
          mode === 'tv'
            ? 'Press [8] on your Remote to Kick'
            : mode === 'mobile'
              ? 'Tap the sky-blue KICK button'
              : 'Press [K] to Kick',
        compactHint: mode === 'tv' ? '8' : mode === 'mobile' ? 'TAP' : 'K',
        mobileHighlight: 'kick',
        targetTestIds: ['btn-kick'],
        gestureType: 'tap',
        keyBadges: mode === 'tv' ? ['8'] : mode === 'mobile' ? [] : ['K'],
      };

    case 'special_grab':
      return {
        stepNumber: 5,
        totalSteps,
        title: 'Use Special or Grab',
        shortLabel: 'SPECIAL / GRAB',
        instruction: 'Unleash your fighter signature move or grab your rival up close.',
        controlHint:
          mode === 'tv'
            ? 'Press [9] (Special) or [7] (Grab)'
            : mode === 'mobile'
              ? 'Tap the purple SIGNATURE or green GRAB button'
              : 'Press [E / B] (Special) or [I] (Grab)',
        compactHint: mode === 'tv' ? '9 / 7' : mode === 'mobile' ? 'TAP' : 'E / I',
        mobileHighlight: 'special_grab',
        targetTestIds: ['btn-signature', 'btn-grab'],
        gestureType: 'tap',
        keyBadges: mode === 'tv' ? ['9', '7'] : mode === 'mobile' ? [] : ['E', 'I'],
      };

    case 'super':
      return {
        stepNumber: 6,
        totalSteps,
        title: 'Unleash Superpower',
        shortLabel: 'SUPER!',
        instruction: 'Your Shakti bar is 100% FULL! Trigger your ultimate finisher now.',
        controlHint:
          mode === 'tv'
            ? 'Press [0] on your Remote for SUPER'
            : mode === 'mobile'
              ? 'Tap the glowing gold SUPER button'
              : 'Press [L] for SUPERPOWER',
        compactHint: mode === 'tv' ? '0' : mode === 'mobile' ? 'TAP' : 'L',
        mobileHighlight: 'super',
        targetTestIds: ['btn-super'],
        gestureType: 'tap',
        keyBadges: mode === 'tv' ? ['0'] : mode === 'mobile' ? [] : ['L'],
      };

    case 'complete':
      return {
        stepNumber: totalSteps,
        totalSteps,
        title: 'Tutorial Complete!',
        shortLabel: 'DONE!',
        instruction: 'You are ready for the Street Brawl — fight on!',
        controlHint: '',
        compactHint: '',
        mobileHighlight: null,
        targetTestIds: [],
        gestureType: 'tap',
        keyBadges: [],
      };
  }
}

/**
 * Friendly training-partner AI used ONLY while the first-fight tutorial is active.
 * Gently walks into comfortable striking distance so the player can easily land
 * Punch / Kick / Special / Super without getting combo-locked while learning.
 */
export function computeTutorialCpuInput(state: MatchState): FighterInput {
  const input: FighterInput = {
    left: false,
    right: false,
    up: false,
    down: false,
    punch: false,
    kick: false,
    grab: false,
    special: false,
    superMove: false,
  };

  if (state.phase !== 'fighting') {
    return input;
  }

  const p1 = state.fighters[0];
  const p2 = state.fighters[1];
  const dx = p1.x - p2.x;
  const dist = Math.abs(dx);

  // Gently close in if far away so Punch/Kick/Grab are always easy to land
  if (dist > 1.6) {
    if (dx < 0) input.left = true;
    else input.right = true;
  }

  return input;
}
