import type { FaceMeasurements, GlassesTransform } from "../types/tryon";

/**
 * Calcule le mapping entre les coordonnées normalisées
 * de MediaPipe (0 à 1, basées sur la résolution NATIVE
 * de la caméra) et les pixels réellement affichés à
 * l'écran, en tenant compte du recadrage causé par
 * `object-fit: cover` sur la balise <video>.
 *
 * Sans ça, dès que le ratio du conteneur affiché diffère
 * du ratio natif de la caméra (ex: 16:9 vs le ratio de ton
 * panneau vidéo), les landmarks sont mal alignés avec
 * l'image visible : c'est exactement ce qui provoque
 * les lunettes mal positionnées sur les yeux.
 */
function getCoverMapping(
  nativeWidth: number,
  nativeHeight: number,
  displayWidth: number,
  displayHeight: number
) {
  const scale = Math.max(
    displayWidth / nativeWidth,
    displayHeight / nativeHeight
  );

  const renderedWidth = nativeWidth * scale;
  const renderedHeight = nativeHeight * scale;

  const offsetX = (renderedWidth - displayWidth) / 2;
  const offsetY = (renderedHeight - displayHeight) / 2;

  return { scale, offsetX, offsetY };
}

export function calculateGlassesTransform(
  face: FaceMeasurements,
  displayWidth: number,
  displayHeight: number,
  nativeWidth: number,
  nativeHeight: number
): GlassesTransform {
  const { scale, offsetX, offsetY } = getCoverMapping(
    nativeWidth,
    nativeHeight,
    displayWidth,
    displayHeight
  );

  /*
   * Conversion des coordonnées normalisées (0-1, espace
   * caméra native) vers des pixels dans l'espace du
   * conteneur affiché, en respectant le recadrage cover.
   */

  function mapX(nx: number) {
    return nx * nativeWidth * scale - offsetX;
  }

  function mapY(ny: number) {
    return ny * nativeHeight * scale - offsetY;
  }

  /*
   * Largeur des lunettes.
   *
   * face.faceWidth est une distance normalisée (0-1) ;
   * on la convertit en pixels affichés via le même scale,
   * puis on applique le facteur de calibration.
   */

  const width = face.faceWidth * nativeWidth * scale * 1.65;

  /*
   * Hauteur approximative
   * de la monture.
   */

  const height = width * 0.42;
  /*
   * La caméra est affichée en miroir (scale-x(-1) CSS).
   * On inverse donc X, en travaillant dans l'espace
   * du conteneur affiché (après mapping cover).
   */

  const centerXRaw = mapX(face.faceCenterX);
  const centerX = displayWidth - centerXRaw;

  const centerY = mapY(face.faceCenterY);

  /*
   * Position finale.
   */

  const x = centerX - width / 2;

  const y = centerY - height / 2;
  /*
   * Rotation de la tête.
   */

  const rotation = -face.angle;

  return {
    x,
    y,
    width,
    height,
    rotation,
  };
}
