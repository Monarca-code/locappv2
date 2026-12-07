import { useCallback, useEffect, useRef, useState } from "react";

/** Starts continuous GPS tracking only after an explicit user action. */
export function useGeolocation() {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [orientationMessage, setOrientationMessage] = useState<string | null>(null);
  const [tracking, setTracking] = useState(false);
  const watchId = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (watchId.current !== null && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setTracking(false);
  }, []);

  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatus("error");
      setMessage("Este dispositivo não suporta localização.");
      return;
    }

    // iOS only allows compass access when asked from the same tap.
    const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
    if (DOE?.requestPermission) {
      DOE.requestPermission()
        .then((permission) => {
          setOrientationMessage(permission === "granted" ? null : "Permita a orientação do dispositivo para ver o cone de direção.");
        })
        .catch(() => setOrientationMessage("A orientação foi bloqueada. Verifique as permissões de movimento do navegador."));
    } else {
      setOrientationMessage(null);
    }

    // Avoid creating multiple GPS watchers after repeated taps.
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }

    setStatus("loading");
    setMessage(null);
    setTracking(true);
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition([pos.coords.latitude, pos.coords.longitude]);
        setStatus("idle");
        setMessage(null);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
          watchId.current = null;
          setTracking(false);
          setStatus("error");
          setMessage("Permissão de localização recusada.");
        } else {
          setStatus("error");
          setMessage(err.code === err.TIMEOUT
            ? "O GPS está a demorar a responder. A tentar obter a localização…"
            : "Não foi possível atualizar a sua localização. Verifique o sinal GPS.");
        }
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 1000 },
    );
  }, []);

  useEffect(() => stop, [stop]);

  return { position, status, message, orientationMessage, tracking, locate, stop };
}
