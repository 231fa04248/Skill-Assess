import { useEffect, useRef, useState } from "react";
import * as tf from "@tensorflow/tfjs";
import * as blazeface from "@tensorflow-models/blazeface";
import * as cocoSsd from "@tensorflow-models/coco-ssd";

const FACE_CHECK_INTERVAL_MS = 180;
const FACE_ALERT_CHECK_INTERVAL_MS = 90;
const FACE_CONFIRMATION_MS = 750;
const PHONE_CHECK_INTERVAL_MS = 3200;
const PHONE_CONFIRMATION_MS = 1500;
const INCIDENT_REPEAT_INTERVAL_MS = 2500;

function useFaceDetection({ enabled = true, onIncident } = {}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const detectorRef = useRef(null);
  const intervalRef = useRef(null);
  const detectionInFlightRef = useRef(false);
  const nativeDetectorDisabledRef = useRef(false);
  const tfSetupPromiseRef = useRef(null);
  const phoneModelPromiseRef = useRef(null);
  const lastPhoneCheckRef = useRef(0);
  const modelsRef = useRef({
    faceModel: null,
    objectModel: null,
  });
  const modelWarningRef = useRef({
    face: false,
    phone: false,
  });
  const onIncidentRef = useRef(onIncident);
  const conditionRef = useRef({
    noFace: { startedAt: 0, lastEscalatedAt: 0, warningActive: false },
    multipleFaces: { startedAt: 0, lastEscalatedAt: 0, warningActive: false },
    phone: { startedAt: 0, lastEscalatedAt: 0, warningActive: false },
  });

  const [cameraState, setCameraState] = useState("idle");
  const [faceStatus, setFaceStatus] = useState("unavailable");
  const [faceCount, setFaceCount] = useState(null);
  const [detectorSupported, setDetectorSupported] = useState(false);
  const [phoneStatus, setPhoneStatus] = useState("unavailable");
  const [phoneCount, setPhoneCount] = useState(0);
  const [liveWarning, setLiveWarning] = useState(null);

  const hasNativeFaceDetector = () =>
    !nativeDetectorDisabledRef.current &&
    typeof window !== "undefined" &&
    typeof window.FaceDetector === "function";

  useEffect(() => {
    onIncidentRef.current = onIncident;
  }, [onIncident]);

  useEffect(() => {
    if (!enabled) {
      setCameraState("idle");
      setFaceStatus("unavailable");
      setFaceCount(null);
      setDetectorSupported(false);
      setPhoneStatus("unavailable");
      setPhoneCount(0);
      setLiveWarning(null);
      detectorRef.current = null;
      nativeDetectorDisabledRef.current = false;
      lastPhoneCheckRef.current = 0;
      conditionRef.current = {
        noFace: { startedAt: 0, lastEscalatedAt: 0, warningActive: false },
        multipleFaces: { startedAt: 0, lastEscalatedAt: 0, warningActive: false },
        phone: { startedAt: 0, lastEscalatedAt: 0, warningActive: false },
      };
      return undefined;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState("unsupported");
      setFaceStatus("camera-unavailable");
      onIncidentRef.current?.({
        type: "camera-unsupported",
        message: "Camera monitoring is unavailable in this browser.",
        severity: 10,
      });
      return undefined;
    }

    let cancelled = false;
    setCameraState("requesting");
    setDetectorSupported(hasNativeFaceDetector());

    navigator.mediaDevices
      .getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 320 },
          height: { ideal: 240 },
          frameRate: { ideal: 24, max: 30 },
        },
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        setCameraState("active");
        setFaceStatus("camera-active");

        const [videoTrack] = stream.getVideoTracks();
        if (videoTrack) {
          videoTrack.addEventListener("ended", () => {
            if (cancelled) return;
            setCameraState("inactive");
            setFaceStatus("camera-stopped");
            setLiveWarning({
              type: "camera-stopped",
              tone: "critical",
              message: "Camera stream stopped during the exam.",
            });
            onIncidentRef.current?.({
              type: "camera-stopped",
              message: "Camera stream stopped during the exam.",
              severity: 18,
            });
          });
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      })
      .catch((error) => {
        if (cancelled) return;

        const nextState = error?.name === "NotAllowedError" ? "denied" : "error";
        setCameraState(nextState);
        setFaceStatus(nextState === "denied" ? "camera-denied" : "camera-error");
        setLiveWarning({
          type: nextState === "denied" ? "camera-denied" : "camera-error",
          tone: "critical",
          message:
            nextState === "denied"
              ? "Camera access was denied. Face monitoring cannot continue."
              : "Camera monitoring failed to start.",
        });

        onIncidentRef.current?.({
          type: nextState === "denied" ? "camera-denied" : "camera-error",
          message:
            nextState === "denied"
              ? "Camera access was denied by the candidate."
              : "Camera monitoring failed to start.",
          severity: nextState === "denied" ? 24 : 14,
        });
      });

    return () => {
      cancelled = true;

      if (intervalRef.current) {
        window.clearTimeout(intervalRef.current);
        intervalRef.current = null;
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || cameraState !== "active") {
      return undefined;
    }

    if (videoRef.current && streamRef.current && !videoRef.current.srcObject) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }

    let cancelled = false;

    const scheduleNextDetection = (delayMs) => {
      if (cancelled) return;
      if (intervalRef.current) {
        window.clearTimeout(intervalRef.current);
      }
      intervalRef.current = window.setTimeout(runDetection, delayMs);
    };

    const resetCondition = (key) => {
      conditionRef.current[key] = {
        startedAt: 0,
        lastEscalatedAt: 0,
        warningActive: false,
      };
    };

    const syncLiveWarning = () => {
      const nextWarning =
        conditionRef.current.multipleFaces.warningActive
          ? {
              type: "multiple-faces-detected",
              tone: "critical",
              message: "Multiple faces stayed in view for more than 1 second.",
            }
          : conditionRef.current.noFace.warningActive
            ? {
                type: "no-face-detected",
                tone: "critical",
                message: "No face was detected for more than 1 second.",
              }
            : conditionRef.current.phone.warningActive
              ? {
                  type: "mobile-phone-detected",
                  tone: "warning",
                  message: "A mobile phone is visible in front of the camera.",
                }
              : null;

      setLiveWarning((previous) => {
        if (
          previous?.type === nextWarning?.type &&
          previous?.tone === nextWarning?.tone &&
          previous?.message === nextWarning?.message
        ) {
          return previous;
        }

        return nextWarning;
      });
    };

    const trackPersistentCondition = ({
      key,
      active,
      confirmAfterMs,
      repeatAfterMs,
      incidentType,
      firstMessage,
      repeatMessage,
      severity,
    }) => {
      const now = Date.now();
      const state = conditionRef.current[key];

      if (!active) {
        if (state.startedAt || state.lastEscalatedAt || state.warningActive) {
          resetCondition(key);
        }
        return;
      }

      if (!state.startedAt) {
        state.startedAt = now;
        state.warningActive = false;
        return;
      }

      if (!state.lastEscalatedAt) {
        if (now - state.startedAt < confirmAfterMs) {
          state.warningActive = false;
          return;
        }

        state.lastEscalatedAt = now;
        state.warningActive = true;
        onIncidentRef.current?.({
          type: incidentType,
          message: firstMessage,
          severity,
        });
        return;
      }

      state.warningActive = true;

      if (now - state.lastEscalatedAt < repeatAfterMs) {
        return;
      }

      state.lastEscalatedAt = now;
      onIncidentRef.current?.({
        type: incidentType,
        message: repeatMessage,
        severity,
      });
    };

    const ensureTensorflowReady = async () => {
      if (!tfSetupPromiseRef.current) {
        tfSetupPromiseRef.current = (async () => {
          try {
            tf.enableProdMode();
          } catch {}

          for (const backend of ["webgl", "cpu"]) {
            try {
              if (tf.getBackend() !== backend) {
                await tf.setBackend(backend);
              }
              await tf.ready();
              if (tf.getBackend() === backend) {
                return backend;
              }
            } catch {}
          }

          await tf.ready();
          return tf.getBackend();
        })();
      }

      return tfSetupPromiseRef.current;
    };

    const ensureFaceDetector = async () => {
      if (detectorRef.current?.detect || modelsRef.current.faceModel?.estimateFaces) {
        setDetectorSupported(true);
        return true;
      }

      if (hasNativeFaceDetector()) {
        try {
          detectorRef.current = new window.FaceDetector({
            fastMode: true,
            maxDetectedFaces: 3,
          });
          setDetectorSupported(true);
          return true;
        } catch {
          detectorRef.current = null;
          nativeDetectorDisabledRef.current = true;
        }
      }

      try {
        await ensureTensorflowReady();
        if (!modelsRef.current.faceModel) {
          modelsRef.current.faceModel = await blazeface.load({
            maxFaces: 3,
            inputWidth: 128,
            inputHeight: 128,
            iouThreshold: 0.3,
            scoreThreshold: 0.75,
          });
        }
        setDetectorSupported(true);
        return true;
      } catch {
        setDetectorSupported(false);
        setFaceStatus("camera-only");

        if (!modelWarningRef.current.face) {
          modelWarningRef.current.face = true;
          onIncidentRef.current?.({
            type: "face-detector-unavailable",
            message: "Face detection could not start, so only camera access is being monitored.",
            severity: 8,
          });
        }

        return false;
      }
    };

    const ensurePhoneDetector = async () => {
      if (!phoneModelPromiseRef.current) {
        phoneModelPromiseRef.current = (async () => {
          try {
            await ensureTensorflowReady();
            if (!modelsRef.current.objectModel) {
              modelsRef.current.objectModel = await cocoSsd.load({
                base: "lite_mobilenet_v2",
              });
            }
            setPhoneStatus("clear");
            return true;
          } catch {
            setPhoneStatus("unavailable");

            if (!modelWarningRef.current.phone) {
              modelWarningRef.current.phone = true;
              onIncidentRef.current?.({
                type: "phone-detector-unavailable",
                message: "Phone detection model could not be loaded in this browser.",
                severity: 6,
              });
            }

            return false;
          }
        })();
      }

      return phoneModelPromiseRef.current;
    };

    const detectFaces = async (video) => {
      if (detectorRef.current?.detect) {
        try {
          const nativeFaces = await detectorRef.current.detect(video);
          return nativeFaces.length;
        } catch {
          detectorRef.current = null;
          nativeDetectorDisabledRef.current = true;
          await ensureFaceDetector();
        }
      }

      if (modelsRef.current.faceModel?.estimateFaces) {
        const predictions = await modelsRef.current.faceModel.estimateFaces(video, false);
        return predictions.length;
      }

      return null;
    };

    const detectPhones = async (video) => {
      if (!modelsRef.current.objectModel?.detect) {
        return null;
      }

      const predictions = await modelsRef.current.objectModel.detect(video, 10);
      return predictions.filter((prediction) => prediction.class === "cell phone" && prediction.score >= 0.35).length;
    };

    const runDetection = async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2 || detectionInFlightRef.current) {
        scheduleNextDetection(FACE_CHECK_INTERVAL_MS);
        return;
      }

      detectionInFlightRef.current = true;

      try {
        const nextFaceCount = await detectFaces(video);
        let nextFaceStatus = null;

        if (!cancelled && nextFaceCount !== null) {
          setFaceCount(nextFaceCount);

          nextFaceStatus = "single-face";
          if (nextFaceCount === 0) nextFaceStatus = "no-face";
          if (nextFaceCount > 1) nextFaceStatus = "multiple-faces";

          setFaceStatus(nextFaceStatus);

          if (nextFaceStatus === "no-face") {
            resetCondition("multipleFaces");
            trackPersistentCondition({
              key: "noFace",
              active: true,
              confirmAfterMs: FACE_CONFIRMATION_MS,
              repeatAfterMs: INCIDENT_REPEAT_INTERVAL_MS,
              incidentType: "no-face-detected",
              firstMessage: "No face was detected in the camera view for more than 1 second.",
              repeatMessage: "Face is still missing from the camera view.",
              severity: 18,
            });
          } else if (nextFaceStatus === "multiple-faces") {
            resetCondition("noFace");
            trackPersistentCondition({
              key: "multipleFaces",
              active: true,
              confirmAfterMs: FACE_CONFIRMATION_MS,
              repeatAfterMs: INCIDENT_REPEAT_INTERVAL_MS,
              incidentType: "multiple-faces-detected",
              firstMessage: "Multiple faces were visible in the camera view for more than 1 second.",
              repeatMessage: "Multiple faces are still visible in the camera view.",
              severity: 26,
            });
          } else {
            resetCondition("noFace");
            resetCondition("multipleFaces");
          }
        }

        const shouldCheckPhone =
          Date.now() - lastPhoneCheckRef.current >= PHONE_CHECK_INTERVAL_MS && nextFaceStatus === "single-face";

        if (shouldCheckPhone) {
          lastPhoneCheckRef.current = Date.now();
          const nextPhoneCount = await detectPhones(video);

          if (!cancelled && nextPhoneCount !== null) {
            setPhoneCount(nextPhoneCount);
            const nextPhoneStatus = nextPhoneCount > 0 ? "phone-detected" : "clear";
            setPhoneStatus(nextPhoneStatus);

            if (nextPhoneCount > 0) {
              trackPersistentCondition({
                key: "phone",
                active: true,
                confirmAfterMs: PHONE_CONFIRMATION_MS,
                repeatAfterMs: INCIDENT_REPEAT_INTERVAL_MS + 1000,
                incidentType: "mobile-phone-detected",
                firstMessage: "A mobile phone was detected in front of the camera.",
                repeatMessage: "A mobile phone is still visible in front of the camera.",
                severity: 28,
              });
            } else {
              resetCondition("phone");
            }
          }
        }
      } catch {
        if (!cancelled) {
          setFaceStatus((previous) => (previous === "unavailable" ? "camera-only" : previous));
        }
      } finally {
        syncLiveWarning();
        detectionInFlightRef.current = false;
      }

      const activeFaceIssue =
        conditionRef.current.noFace.startedAt > 0 || conditionRef.current.multipleFaces.startedAt > 0;

      scheduleNextDetection(activeFaceIssue ? FACE_ALERT_CHECK_INTERVAL_MS : FACE_CHECK_INTERVAL_MS);
    };

    const startDetection = async () => {
      await ensureFaceDetector();
      if (cancelled) return;

      void ensurePhoneDetector();
      await runDetection();
    };

    startDetection();

    return () => {
      cancelled = true;
      detectionInFlightRef.current = false;
      if (intervalRef.current) {
        window.clearTimeout(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [cameraState, enabled]);

  return {
    videoRef,
    cameraState,
    faceStatus,
    faceCount,
    detectorSupported,
    phoneStatus,
    phoneCount,
    liveWarning,
    streamActive: cameraState === "active",
  };
}

export default useFaceDetection;
