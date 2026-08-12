export interface FaceMeasurements {
  /**
   * Largeur du visage normalisée entre 0 et 1.
   */
  faceWidth: number;

  /**
   * Centre horizontal du visage.
   */
  faceCenterX: number;

  /**
   * Centre vertical du visage.
   */
  faceCenterY: number;

  /**
   * Position de l'œil gauche.
   */
  leftEyeX: number;
  leftEyeY: number;

  /**
   * Position de l'œil droit.
   */
  rightEyeX: number;
  rightEyeY: number;

  /**
   * Distance entre les deux yeux.
   */
  eyeDistance: number;

  /**
   * Inclinaison du visage.
   */
  angle: number;
}

export interface GlassesTransform {
  /**
   * Position horizontale en pixels.
   */
  x: number;

  /**
   * Position verticale en pixels.
   */
  y: number;

  /**
   * Largeur des lunettes.
   */
  width: number;

  /**
   * Hauteur des lunettes.
   */
  height: number;

  /**
   * Rotation des lunettes.
   */
  rotation: number;
}
