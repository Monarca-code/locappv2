import { useCallback, useState } from "react";

/** Asks for GPS only when `locate()` is called by an explicit user action. */
export function useGeolocation() {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [orientationMessage, setOrientationMessage] = useState<string | null>(null);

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
    setStatus("loading");
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition([pos.coords.latitude, pos.coords.longitude]);
        setStatus("idle");
      },
      (err) => {
        setStatus("error");
        setMessage(err.code === err.PERMISSION_DENIED ? "Permissão de localização recusada." : "Não foi possível obter a sua localização.");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }, []);

  return { position, status, message, orientationMessage, locate };
}
