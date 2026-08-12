import {
  Camera,
  Columns2,
  Settings,
  Sparkles,
  SwitchCamera,
  X,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import { products } from "../data/products";

import { CameraView } from "../components/tryon/CameraView";
import { GlassesOverlay } from "../components/tryon/GlassesOverlay";

import { useCamera } from "../hooks/useCamera";
import { useFaceLandmarker } from "../hooks/useFaceLandmarker";

import { extractFaceMeasurements } from "../utils/faceGeometry";
import { calculateGlassesTransform } from "../utils/glassesPosition";

import type { GlassesTransform } from "../types/tryon";

export function TryOnPage() {
  /*
   * ==================================
   * PRODUITS
   * ==================================
   */

  const [active, setActive] = useState(0);

  const frames = useMemo(() => products.slice(0, 6), []);

  const current = frames[active];

  /*
   * ==================================
   * RESPONSIVE
   * ==================================
   *
   * IMPORTANT :
   * On ne monte qu'une seule vidéo dans le DOM.
   *
   * Avant :
   * - vidéo desktop
   * - vidéo mobile
   * - même videoRef
   *
   * Maintenant :
   * - une seule CameraView
   * - selon la largeur réelle de l'écran
   */

  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.matchMedia("(max-width: 1023px)").matches;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 1023px)");

    const handleChange = (event: MediaQueryListEvent) => {
      setIsMobile(event.matches);
    };

    /*
     * Vérification initiale
     */
    setIsMobile(mediaQuery.matches);

    /*
     * Écoute des changements de largeur
     */
    mediaQuery.addEventListener("change", handleChange);

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  /*
   * ==================================
   * CAMERA
   * ==================================
   */

  const {
    videoRef,
    stream,
    isLoading: cameraLoading,
    error: cameraError,
    startCamera,
    stopCamera,
  } = useCamera();

  /*
   * ==================================
   * MEDIAPIPE
   * ==================================
   */

  const {
    faceLandmarkerRef,
    isLoading: faceLoading,
    error: faceError,
  } = useFaceLandmarker();

  /*
   * ==================================
   * POSITION LUNETTES
   * ==================================
   */

  const [glassesTransform, setGlassesTransform] =
    useState<GlassesTransform | null>(null);

  /*
   * ==================================
   * ANIMATION
   * ==================================
   */

  const animationFrameRef = useRef<number | null>(null);

  const lastVideoTimeRef = useRef(-1);

  /*
   * ==================================
   * FIX HAUTEUR APPLICATION
   * ==================================
   */

  useEffect(() => {
    const setAppHeight = () => {
      document.documentElement.style.setProperty(
        "--app-height",
        `${window.innerHeight}px`
      );
    };

    setAppHeight();

    window.addEventListener("resize", setAppHeight);
    window.addEventListener("orientationchange", setAppHeight);

    return () => {
      window.removeEventListener("resize", setAppHeight);
      window.removeEventListener("orientationchange", setAppHeight);
    };
  }, []);

  /*
   * ==================================
   * RATTACHER LE STREAM À LA VIDÉO
   * ==================================
   *
   * Très important.
   *
   * Lorsque l'on passe :
   *
   * desktop -> mobile
   *
   * ou
   *
   * mobile -> desktop
   *
   * React détruit l'ancien <video>
   * et crée un nouveau <video>.
   *
   * Le MediaStream doit donc être
   * réattaché au nouveau élément vidéo.
   */

  useEffect(() => {
    const video = videoRef.current;

    if (!video || !stream) {
      return;
    }

    /*
     * Attacher le flux caméra
     */
    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }

    /*
     * Lancer la lecture
     */
    const playVideo = async () => {
      try {
        await video.play();
      } catch (error) {
        /*
         * Le navigateur peut refuser play()
         * avant une interaction utilisateur.
         *
         * Ce n'est pas forcément une erreur caméra.
         */
        console.debug("Lecture vidéo en attente :", error);
      }
    };

    playVideo();
  }, [stream, isMobile, videoRef]);

  /*
   * ==================================
   * DETECTION VISAGE
   * ==================================
   */

  const detectFace = useCallback(() => {
    const video = videoRef.current;

    const faceLandmarker = faceLandmarkerRef.current;

    /*
     * MediaPipe pas encore disponible.
     */
    if (!video || !faceLandmarker) {
      animationFrameRef.current =
        requestAnimationFrame(detectFace);

      return;
    }

    /*
     * Vidéo pas encore prête.
     */
    if (
      video.readyState <
      HTMLMediaElement.HAVE_CURRENT_DATA
    ) {
      animationFrameRef.current =
        requestAnimationFrame(detectFace);

      return;
    }

    /*
     * Pas encore de dimensions vidéo.
     */
    if (
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      animationFrameRef.current =
        requestAnimationFrame(detectFace);

      return;
    }

    /*
     * Éviter de traiter deux fois
     * la même frame.
     */
    if (
      video.currentTime ===
      lastVideoTimeRef.current
    ) {
      animationFrameRef.current =
        requestAnimationFrame(detectFace);

      return;
    }

    lastVideoTimeRef.current = video.currentTime;

    try {
      /*
       * Timestamp obligatoire
       * pour detectForVideo().
       */
      const timestamp = performance.now();

      const result =
        faceLandmarker.detectForVideo(
          video,
          timestamp
        );

      /*
       * Extraire les données du visage.
       */
      const face =
        extractFaceMeasurements(result);

      /*
       * Aucun visage détecté.
       */
      if (!face) {
        setGlassesTransform(null);

        animationFrameRef.current =
          requestAnimationFrame(detectFace);

        return;
      }

      /*
       * Dimensions visibles à l'écran.
       */
      const width = video.clientWidth;
      const height = video.clientHeight;

      /*
       * Dimensions natives de la caméra.
       */
      const videoWidth = video.videoWidth;
      const videoHeight = video.videoHeight;

      /*
       * Calcul de la position des lunettes.
       *
       * Les dimensions visibles + natives
       * permettent de corriger le recadrage
       * causé par object-fit: cover.
       */
      const transform =
        calculateGlassesTransform(
          face,
          width,
          height,
          videoWidth,
          videoHeight
        );

      setGlassesTransform(transform);
    } catch (error) {
      console.error(
        "Erreur détection visage :",
        error
      );
    }

    /*
     * Frame suivante.
     */
    animationFrameRef.current =
      requestAnimationFrame(detectFace);
  }, [videoRef, faceLandmarkerRef]);

  /*
   * ==================================
   * LANCER LA DETECTION
   * ==================================
   */

  useEffect(() => {
    if (!stream || faceLoading) {
      return;
    }

    /*
     * Réinitialiser le temps de la vidéo.
     */
    lastVideoTimeRef.current = -1;

    /*
     * Lancer la boucle.
     */
    animationFrameRef.current =
      requestAnimationFrame(detectFace);

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(
          animationFrameRef.current
        );

        animationFrameRef.current = null;
      }
    };
  }, [stream, faceLoading, detectFace]);

  /*
   * ==================================
   * LORS DU CHANGEMENT DES VIDÉOS
   * ==================================
   *
   * Quand on passe desktop/mobile,
   * on réinitialise la détection.
   */

  useEffect(() => {
    lastVideoTimeRef.current = -1;
    setGlassesTransform(null);
  }, [isMobile]);

  /*
   * ==================================
   * CLEANUP
   * ==================================
   */

  useEffect(() => {
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(
          animationFrameRef.current
        );

        animationFrameRef.current = null;
      }

      stopCamera();
    };
  }, [stopCamera]);

  /*
   * ==================================
   * ETAT CHARGEMENT
   * ==================================
   */

  const loading =
    cameraLoading || faceLoading;

  /*
   * ==================================
   * RENDER
   * ==================================
   */

  return (
    <div
      className="relative bg-black text-white"
      style={{
        minHeight:
          "var(--app-height, 100vh)",
      }}
    >
      {/* ==================================================
          DESKTOP
          ================================================== */}

      {!isMobile && (
        <div
          className="grid lg:grid-cols-[280px_1fr_72px]"
          style={{
            height:
              "var(--app-height, 100vh)",
          }}
        >
          {/* ==================================
              SIDEBAR GAUCHE
              ================================== */}

          <aside className="h-full min-h-0 overflow-y-auto border-r border-white/10 bg-neutral-950 p-4">
            <div className="mb-4 flex items-center justify-between">
              <Link
                to="/"
                className="text-lg font-extrabold"
              >
                Visiony
              </Link>

              <Link
                to={`/product/${current.id}`}
                className="text-white/70 hover:text-white"
              >
                <X className="h-5 w-5" />
              </Link>
            </div>

            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-white/50">
              Choisir une monture
            </p>

            <ul className="space-y-2">
              {frames.map((p, i) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setActive(i)
                    }
                    className={[
                      "flex w-full items-center gap-3 rounded-md border p-2 text-left transition-colors",

                      active === i
                        ? "border-white bg-white/10"
                        : "border-transparent hover:bg-white/5",
                    ].join(" ")}
                  >
                    <img
                      src={p.image}
                      alt=""
                      className="h-14 w-14 rounded object-cover"
                    />

                    <div>
                      <p className="text-xs text-white/60">
                        {p.brand}
                      </p>

                      <p className="text-sm font-semibold">
                        {p.name}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-6 space-y-2">
              <Link
                to="/try-on/compare"
                className="flex items-center gap-2 rounded-md border border-white/20 px-3 py-2.5 text-sm font-semibold hover:bg-white/10"
              >
                <Columns2 className="h-4 w-4" />
                Comparer
              </Link>

              <Link
                to="/try-on/results"
                className="flex items-center gap-2 rounded-md bg-white px-3 py-2.5 text-sm font-semibold text-black hover:bg-neutral-200"
              >
                <Sparkles className="h-4 w-4" />
                Voir résultats
              </Link>
            </div>
          </aside>

          {/* ==================================
              CAMERA DESKTOP
              ================================== */}

          <div className="relative h-full min-h-0 overflow-hidden bg-black">
            {/*
             * UNE SEULE CameraView dans le DOM
             */}
            <CameraView
              videoRef={videoRef}
            />

            {/* LUNETTES */}

            <GlassesOverlay
              image={current.image}
              name={current.name}
              transform={glassesTransform}
            />

            {/* ==================================
                AVANT CAMERA
                ================================== */}

            {!stream && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-neutral-950">
                <Camera className="mb-4 h-12 w-12 text-white/50" />

                <h2 className="text-xl font-bold">
                  Essayage virtuel
                </h2>

                <p className="mt-2 text-sm text-white/50">
                  Activez votre caméra pour
                  commencer
                </p>

                <button
                  type="button"
                  onClick={startCamera}
                  className="mt-6 rounded-md bg-white px-5 py-3 text-sm font-semibold text-black hover:bg-neutral-200"
                >
                  Activer la caméra
                </button>
              </div>
            )}

            {/* ==================================
                LOADING
                ================================== */}

            {loading && (
              <div className="absolute left-4 top-4 z-30 rounded-md bg-black/70 px-4 py-3 text-sm backdrop-blur">
                Chargement...
              </div>
            )}

            {/* ==================================
                ERROR
                ================================== */}

            {(cameraError ||
              faceError) && (
              <div className="absolute bottom-6 left-6 right-6 z-30 rounded-md bg-red-600/90 px-4 py-3 text-sm">
                {cameraError ||
                  faceError}
              </div>
            )}

            {/* ==================================
                INFO PRODUIT
                ================================== */}

            {stream && (
              <div className="absolute bottom-6 left-6 z-20 rounded-md bg-black/60 px-4 py-3 backdrop-blur">
                <p className="text-xs text-white/60">
                  {current.brand}
                </p>

                <p className="font-bold">
                  {current.name} ·{" "}
                  {current.price} DT
                </p>
              </div>
            )}
          </div>

          {/* ==================================
              SIDEBAR DROITE
              ================================== */}

          <aside className="flex h-full min-h-0 flex-col items-center gap-4 border-l border-white/10 bg-neutral-950 py-6">
            <button
              type="button"
              onClick={
                stream
                  ? stopCamera
                  : startCamera
              }
              className="rounded-full p-3 hover:bg-white/10"
              aria-label="Caméra"
            >
              <Camera className="h-5 w-5" />
            </button>

            <button
              type="button"
              className="rounded-full p-3 hover:bg-white/10"
              aria-label="Retourner"
            >
              <SwitchCamera className="h-5 w-5" />
            </button>

            <Link
              to="/try-on/compare"
              className="rounded-full p-3 hover:bg-white/10"
              aria-label="Comparer"
            >
              <Columns2 className="h-5 w-5" />
            </Link>

            <button
              type="button"
              className="mt-auto rounded-full p-3 hover:bg-white/10"
              aria-label="Réglages"
            >
              <Settings className="h-5 w-5" />
            </button>
          </aside>
        </div>
      )}

      {/* ==================================================
          MOBILE
          ================================================== */}

      {isMobile && (
        <div
          className="relative flex flex-col"
          style={{
            height:
              "var(--app-height, 100vh)",
          }}
        >
          {/* ==================================
              HEADER MOBILE
              ================================== */}

          <div className="absolute left-0 right-0 top-0 z-30 flex items-center justify-between px-4 py-4">
            <Link
              to="/"
              className="text-lg font-extrabold"
            >
              Visiony
            </Link>

            <Link
              to="/shop"
              className="rounded-full bg-black/40 p-2 backdrop-blur"
            >
              <X className="h-5 w-5" />
            </Link>
          </div>

          {/* ==================================
              CAMERA MOBILE
              ================================== */}

          <div className="relative flex-1 min-h-0 overflow-hidden bg-black">
            {/*
             * UNE SEULE CameraView dans le DOM
             */}
            <CameraView
              videoRef={videoRef}
            />

            {/* LUNETTES */}

            <GlassesOverlay
              image={current.image}
              name={current.name}
              transform={glassesTransform}
            />

            {/* ==================================
                AVANT CAMERA
                ================================== */}

            {!stream && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-neutral-950 px-6 text-center">
                <Camera className="mb-4 h-12 w-12 text-white/50" />

                <h2 className="text-xl font-bold">
                  Essayage virtuel
                </h2>

                <p className="mt-2 text-sm text-white/50">
                  Activez votre caméra pour
                  commencer
                </p>

                <button
                  type="button"
                  onClick={startCamera}
                  className="mt-6 rounded-md bg-white px-5 py-3 text-sm font-semibold text-black"
                >
                  Activer la caméra
                </button>
              </div>
            )}

            {/* ==================================
                LOADING
                ================================== */}

            {loading && (
              <div className="absolute left-4 top-20 z-30 rounded-md bg-black/70 px-4 py-3 text-sm backdrop-blur">
                Chargement...
              </div>
            )}

            {/* ==================================
                ERROR
                ================================== */}

            {(cameraError ||
              faceError) && (
              <div className="absolute bottom-36 left-4 right-4 z-30 rounded-md bg-red-600/90 px-4 py-3 text-sm">
                {cameraError ||
                  faceError}
              </div>
            )}
          </div>

          {/* ==================================
              PANEL MOBILE
              ================================== */}

          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black via-black/80 to-transparent px-4 pb-6 pt-16">
            <p className="mb-3 text-center text-sm font-semibold">
              {current.brand}{" "}
              {current.name}
            </p>

            {/* ==================================
                LUNETTES
                ================================== */}

            <div className="mb-4 flex gap-3 overflow-x-auto pb-1">
              {frames.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    setActive(i)
                  }
                  className={[
                    "h-16 w-16 shrink-0 overflow-hidden rounded-md border-2",

                    active === i
                      ? "border-white"
                      : "border-transparent opacity-70",
                  ].join(" ")}
                >
                  <img
                    src={p.image}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>

            {/* ==================================
                CONTROLES
                ================================== */}

            <div className="flex items-center justify-center gap-6">
              <Link
                to="/try-on/compare"
                className="rounded-full bg-white/15 p-3 backdrop-blur"
              >
                <Columns2 className="h-5 w-5" />
              </Link>

              <button
                type="button"
                onClick={
                  stream
                    ? stopCamera
                    : startCamera
                }
                className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/20"
                aria-label="Caméra"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white">
                  <Camera className="h-5 w-5 text-black" />
                </span>
              </button>

              <Link
                to="/try-on/results"
                className="rounded-full bg-white/15 p-3 backdrop-blur"
              >
                <Sparkles className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

