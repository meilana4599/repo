// Minimal web-only stub for `react-native-reanimated`.
//
// Reanimated 4 has no web entry point in its package.json, so on web Metro resolves
// its native build, whose feature-flags module touches TurboModuleRegistry /
// NativeModules at import time and crashes hydration (react-native-web exports
// neither). The scan screen itself uses no animations, so a no-op implementation is
// enough to let the app mount and hydrate in a browser preview. Used ONLY when
// Metro resolves for platform === 'web' (see metro.config.js); the native Android
// build is untouched and keeps the real Reanimated.
import { Image, ScrollView, Text, View } from 'react-native'

export const Animated = {
  View,
  Text,
  Image,
  ScrollView,
  createAnimatedComponent: (component: unknown) => component,
}

export function createAnimatedComponent(component: unknown) {
  return component
}

export class SharedValue<T> {
  private _value: T
  constructor(initial: T) {
    this._value = initial
  }
  get value(): T {
    return this._value
  }
  set value(v: T) {
    this._value = v
  }
  get(): T {
    return this._value
  }
  set(v: T): void {
    this._value = v
  }
  addListener(): () => void {
    return () => {}
  }
  removeListener(): void {}
  modify(modifier: (v: T) => T): void {
    this._value = modifier(this._value)
  }
}

export function useSharedValue<T>(initial: T): SharedValue<T> {
  return new SharedValue(initial)
}

export function useAnimatedStyle<T extends object>(style: () => T): T {
  return style()
}

export function useAnimatedRef<T>(): { current: T | null } {
  return { current: null }
}

export function useDerivedValue<T>(fn: () => T): SharedValue<T> {
  return new SharedValue(fn())
}

export function useAnimatedProps<T extends object>(fn: () => T): T {
  return fn()
}

export function useAnimatedReaction<T>(_prepare: () => T, _react: (v: T) => void) {}

export function useAnimatedScrollHandler() {
  return {}
}

export function useAnimatedSensor() {
  return { sensor: null }
}

export function useFrameCallback() {}

export function useAnimatedKeyboard() {
  return { height: { value: 0 }, state: { value: 'closed' } }
}

export function useReducedMotion() {
  return false
}

export function useScrollOffset() {
  return { value: 0 }
}

export function useTimestamp() {
  return 0
}

export function useComposedEventHandler() {
  return () => {}
}

export function useEvent() {
  return () => {}
}

export function useHandler() {
  return {}
}

export function withTiming<T>(value: T): T {
  return value
}

export function withSpring<T>(value: T): T {
  return value
}

export function withDecay<T>(value: T): T {
  return value
}

export function withDelay<T>(_delay: number, value: T): T {
  return value
}

export function withRepeat<T>(value: T): T {
  return value
}

export function withSequence<T>(...values: T[]): T {
  return values[values.length - 1]
}

export function withClamp<T>(value: T): T {
  return value
}

export function cancelAnimation() {}

export function interpolate(value: number): number {
  return value
}

export function interpolateColor(): string {
  return '#000000'
}

export function isSharedValue(value: unknown): boolean {
  return !!value && typeof value === 'object' && 'value' in (value as object)
}

export function isWorkletFunction(): boolean {
  return false
}

export function makeMutable<T>(value: T): SharedValue<T> {
  return new SharedValue(value)
}

export function measure(): null {
  return null
}

export function runOnJS<T extends (...args: never[]) => unknown>(fn: T): T {
  return fn
}

export function runOnUI<T extends (...args: never[]) => unknown>(fn: T): T {
  return fn
}

export function runOnUIAsync() {
  return Promise.resolve()
}

export const Easing = {
  linear: (t: number) => t,
  ease: (t: number) => t,
  quad: (t: number) => t,
  cubic: (t: number) => t,
  inOut: (e: (t: number) => number) => e,
  out: (e: (t: number) => number) => e,
  in: (e: (t: number) => number) => e,
  bezier: () => (t: number) => t,
}

export const Extrapolation = { IDENTITY: 'identity', CLAMP: 'clamp', EXTEND: 'extend' } as const
export const Extrapolate = Extrapolation
export const ReduceMotion = { System: 'system', Always: 'always', Never: 'never' } as const
export const SensorType = { ACCELEROMETER: 1, GYROSCOPE: 2, GRAVITY: 3, MAGNETIC_FIELD: 4, ROTATION: 5 } as const
export const KeyboardState = { OPEN: 'open', CLOSED: 'closed', OPENING: 'opening', CLOSING: 'closing', UNKNOWN: 'unknown' } as const
export const InterfaceOrientation = { ROTATION_0: 0, ROTATION_90: 90, ROTATION_180: 180, ROTATION_270: 270 } as const
export const IOSReferenceFrame = { X: 0, Y: 1, Z: 2, XMagneticNorth: 3, XArbitraryZVertical: 4, XArbitraryCorrectedZVertical: 5, YMagneticNorth: 6, YArbitraryZVertical: 7 } as const
export const ReanimatedLogLevel = { warn: 1, error: 2, info: 3 } as const

export function configureReanimatedLogger() {}
export function enableLayoutAnimations() {}
export function getViewProp() {}
export function isConfigured() {
  return false
}
export function isReanimated3() {
  return false
}
export function getStaticFeatureFlag() {
  return false
}
export function getDynamicFeatureFlag() {
  return false
}
export function setDynamicFeatureFlag() {}
export function advanceAnimationByFrame() {}
export function advanceAnimationByTime() {}
export function getAnimatedStyle() {
  return {}
}
export function setUpTests() {}
export function isColor() {
  return false
}
export function convertToRGBA() {
  return { r: 0, g: 0, b: 0, a: 1 }
}
export function contrastColor() {
  return '#000000'
}
export const DynamicColorIOS = {}
export const PlatformColor = () => '#000000'
export function processColor(): number {
  return 0
}
export function clamp(value: number): number {
  return value
}

// Animation builders: heroui-native constructs `new Keyframe({...})` and calls
// `FadeInUp.springify().withInitialValues({...})` at module scope, so these must be
// real (no-op) classes/instances, not plain objects.
export class BaseAnimationBuilder {
  springify() {
    return this
  }
  withInitialValues() {
    return this
  }
  duration() {
    return this
  }
  delay() {
    return this
  }
  damping() {
    return this
  }
  dampingRatio() {
    return this
  }
  mass() {
    return this
  }
  stiffness() {
    return this
  }
  overshootClamping() {
    return this
  }
  restDisplacementThreshold() {
    return this
  }
  restSpeedThreshold() {
    return this
  }
  energy() {
    return this
  }
  rotate() {
    return this
  }
  easing() {
    return this
  }
  withCallback() {
    return this
  }
  getDelayFunction() {
    return () => this
  }
  build() {
    return {}
  }
}

export class ComplexAnimationBuilder extends BaseAnimationBuilder {}

export class Keyframe extends BaseAnimationBuilder {
  constructor(def?: unknown) {
    super()
    this.def = def
  }
  def?: unknown
}

function builder() {
  return new ComplexAnimationBuilder()
}

export const FadeIn = builder()
export const FadeInDown = builder()
export const FadeInLeft = builder()
export const FadeInRight = builder()
export const FadeInUp = builder()
export const FadeOut = builder()
export const FadeOutDown = builder()
export const FadeOutLeft = builder()
export const FadeOutRight = builder()
export const FadeOutUp = builder()
export const BounceIn = builder()
export const BounceInDown = builder()
export const BounceInLeft = builder()
export const BounceInRight = builder()
export const BounceInUp = builder()
export const BounceOut = builder()
export const BounceOutDown = builder()
export const BounceOutLeft = builder()
export const BounceOutRight = builder()
export const BounceOutUp = builder()
export const FlipInEasyX = builder()
export const FlipInEasyY = builder()
export const FlipInXDown = builder()
export const FlipInXUp = builder()
export const FlipInYLeft = builder()
export const FlipInYRight = builder()
export const FlipOutEasyX = builder()
export const FlipOutEasyY = builder()
export const FlipOutXDown = builder()
export const FlipOutXUp = builder()
export const FlipOutYLeft = builder()
export const FlipOutYRight = builder()
export const JumpingTransition = builder()
export const LightSpeedInLeft = builder()
export const LightSpeedInRight = builder()
export const LightSpeedOutLeft = builder()
export const LightSpeedOutRight = builder()
export const LinearTransition = builder()
export const PinwheelIn = builder()
export const PinwheelOut = builder()
export const RollInLeft = builder()
export const RollInRight = builder()
export const RollOutLeft = builder()
export const RollOutRight = builder()
export const RotateInDownLeft = builder()
export const RotateInDownRight = builder()
export const RotateInUpLeft = builder()
export const RotateInUpRight = builder()
export const RotateOutDownLeft = builder()
export const RotateOutDownRight = builder()
export const RotateOutUpLeft = builder()
export const RotateOutUpRight = builder()
export const SlideInDown = builder()
export const SlideInLeft = builder()
export const SlideInRight = builder()
export const SlideInUp = builder()
export const SlideOutDown = builder()
export const SlideOutLeft = builder()
export const SlideOutRight = builder()
export const SlideOutUp = builder()
export const StretchInX = builder()
export const StretchInY = builder()
export const StretchOutX = builder()
export const StretchOutY = builder()
export const ZoomIn = builder()
export const ZoomInDown = builder()
export const ZoomInEasyDown = builder()
export const ZoomInEasyUp = builder()
export const ZoomInLeft = builder()
export const ZoomInRight = builder()
export const ZoomInRotate = builder()
export const ZoomInUp = builder()
export const ZoomOut = builder()
export const ZoomOutDown = builder()
export const ZoomOutEasyDown = builder()
export const ZoomOutEasyUp = builder()
export const ZoomOutLeft = builder()
export const ZoomOutRight = builder()
export const ZoomOutRotate = builder()
export const ZoomOutUp = builder()
export const CurvedTransition = builder()
export const FadingTransition = builder()
export const SharedTransition = builder()
export const Layout = builder()
export const LayoutAnimationConfig = {}
export const SharedTransitionBoundary = View
export const PerformanceMonitor = { get: () => null }
export const ReducedMotionConfig = {}
export function getUseOfValueInStyleWarning() {
  return ''
}
export const css = {}
export const linear = (t: number) => t
export const cubicBezier = () => (t: number) => t
export function defineAnimation<T>(fn: T): T {
  return fn
}
export class NativeEventsManager {
  attachEvents() {}
  detachEvents() {}
  updateEventHandler() {}
  getEventViewTag() {
    return -1
  }
}
export const GentleSpringConfig = {}
export const GentleSpringConfigWithDuration = {}
export const Reanimated3DefaultSpringConfig = {}
export const Reanimated3DefaultSpringConfigWithDuration = {}
export const SnappySpringConfig = {}
export const SnappySpringConfigWithDuration = {}
export const WigglySpringConfig = {}
export const WigglySpringConfigWithDuration = {}

export default Animated
