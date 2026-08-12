import type {
  FaceLandmarkerResult,
  NormalizedLandmark,
} from "@mediapipe/tasks-vision";

import type { FaceMeasurements } from "../types/tryon";

function distance(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;

  return Math.sqrt(dx * dx + dy * dy);
}

export function extractFaceMeasurements(
  result: FaceLandmarkerResult
): FaceMeasurements | null {
  if (!result.faceLandmarks || result.faceLandmarks.length === 0) {
    return null;
  }

  const landmarks = result.faceLandmarks[0];

  /*
   * Quelques landmarks importants
   *
   * 33  → œil gauche
   * 263 → œil droit
   * 234 → côté gauche du visage
   * 454 → côté droit du visage
   */

  const leftEye = landmarks[33];

  const rightEye = landmarks[263];

  const leftFace = landmarks[234];

  const rightFace = landmarks[454];

  if (!leftEye || !rightEye || !leftFace || !rightFace) {
    return null;
  }

  const faceWidth = distance(leftFace, rightFace);

  const eyeDistance = distance(leftEye, rightEye);

  const faceCenterX = (leftFace.x + rightFace.x) / 2;

  const faceCenterY = (leftEye.y + rightEye.y) / 2;

  const angle =
    Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) *
    (180 / Math.PI);

  return {
    faceWidth,

    faceCenterX,
    faceCenterY,

    leftEyeX: leftEye.x,
    leftEyeY: leftEye.y,

    rightEyeX: rightEye.x,
    rightEyeY: rightEye.y,

    eyeDistance,

    angle,
  };
}
