/**
 * Public surface of the Virtual Try-On module.
 *
 * Everything outside `src/tryon` and `src/components/tryon` should import from
 * here rather than reaching into submodules, so the internals stay free to move
 * as camera, tracking and rendering land.
 *
 * Exception: catalog pages (`ProductPage`, shop cards) must import
 * `isTryOnCompatible` from `./calibration` — this barrel evaluates Three.js
 * and the engine, which must stay in the lazy `/try-on` chunk.
 */
export { detectCapabilities } from './support'
export { cameraEngineFactory, createCameraEngine } from './camera/cameraEngine'
export { createTryOnEngine, tryOnEngineFactory } from './createTryOnEngine'
export type { CameraEngineOptions } from './camera/cameraEngine'
export { TryOnCancelledError, TryOnModelError, toCameraErrorCode } from './camera/errors'
export {
  acquireCameraStream,
  attachStreamToVideo,
  detachStreamFromVideo,
  queryCameraPermission,
  stopStream,
} from './camera/mediaStream'
export type { CameraPermissionState } from './camera/mediaStream'
export { useTryOnSession } from './react/useTryOnSession'
export type {
  TryOnSession,
  UseTryOnSessionOptions,
} from './react/useTryOnSession'
export { DEFAULT_CALIBRATION, inferFrameFinish, isTryOnCompatible, modelKey, resolveCalibration } from './calibration'
export type { CalibrationOverrides } from './calibration'
export {
  applyProductFit,
  DEFAULT_MODEL_ROTATION,
  DEFAULT_PRODUCT_FIT,
  mergeProductFit,
  serializeCatalogFit,
} from './fit/productFit'
export type { FitTransformTarget } from './fit/productFit'
export { CAMERA_CONSTRAINTS, DEFAULT_CAMERA_FACING, DEV_CALIBRATE_PARAM, DEV_DEBUG_PARAM, TRYON_ASSETS } from './config'
export type {
  CameraFacing,
  FaceMeasurements,
  GlassesShape,
  ResolvedCalibration,
  TryOnCapabilities,
  TryOnEngine,
  TryOnEngineFactory,
  TryOnEngineMounts,
  TryOnEngineOptions,
  TryOnError,
  TryOnErrorCode,
  TryOnPhase,
  TryOnStatus,
  GlassesAssetStatus,
  TryOnUnsupportedReason,
  Vec3,
  ProductFit,
  ProductFitOverride,
  FrameFinish,
  VirtualTryOnConfig,
} from './types'
export { estimateHeadPose, HeadPoseSmoother } from './tracking/headPose'
export type { HeadPose } from './tracking/headPose'
export type {
  FaceTrackingFrame,
  FaceTrackingState,
  LandmarkPoint,
} from './tracking/types'
export { createGlassesRenderer, GlassesModel, GlassesRenderer } from './render'
export type { GlassesSource } from './render'
export {
  computeGlassesTransform,
  extractFaceAnchors,
  GlassesTransformFilter,
  GLASSES_REST_IPD,
} from './fit'
export type { FaceAnchors, GlassesTransform } from './fit'
