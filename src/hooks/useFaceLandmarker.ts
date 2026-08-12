import {
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  FaceLandmarker,
  FilesetResolver,
} from '@mediapipe/tasks-vision'

export function useFaceLandmarker() {
  const faceLandmarkerRef =
    useRef<FaceLandmarker | null>(null)

  const [isLoading, setIsLoading] =
    useState(true)

  const [error, setError] =
    useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    async function loadFaceLandmarker() {
      try {
        setIsLoading(true)
        setError(null)

        console.log(
          '⏳ Chargement de MediaPipe...'
        )

        /*
         * IMPORTANT :
         *
         * On utilise la même version que
         * celle installée dans le projet :
         *
         * @mediapipe/tasks-vision@1.0.1
         */

        const vision =
          await FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm'
          )

        if (!mounted) {
          return
        }

        console.log(
          '✅ WASM MediaPipe chargé'
        )

        const landmarker =
          await FaceLandmarker.createFromOptions(
            vision,
            {
              baseOptions: {
                modelAssetPath:
                  '/models/face_landmarker.task',
              },

              runningMode: 'VIDEO',

              numFaces: 1,

              minFaceDetectionConfidence: 0.5,

              minFacePresenceConfidence: 0.5,

              minTrackingConfidence: 0.5,

              outputFaceBlendshapes: false,

              outputFacialTransformationMatrixes:
                true,
            }
          )

        if (!mounted) {
          landmarker.close()
          return
        }

        faceLandmarkerRef.current =
          landmarker

        console.log(
          '✅ MediaPipe Face Landmarker chargé'
        )

        setIsLoading(false)
      } catch (err) {
        console.error(
          '❌ Erreur MediaPipe :',
          err
        )

        if (mounted) {
          setError(
            'Impossible de charger MediaPipe Face Landmarker.'
          )

          setIsLoading(false)
        }
      }
    }

    loadFaceLandmarker()

    return () => {
      mounted = false

      if (faceLandmarkerRef.current) {
        faceLandmarkerRef.current.close()

        faceLandmarkerRef.current = null
      }
    }
  }, [])

  return {
    faceLandmarkerRef,
    isLoading,
    error,
  }
}

