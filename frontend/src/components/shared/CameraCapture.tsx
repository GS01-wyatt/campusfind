import { useEffect, useRef, useState } from "react";
import { Camera, RotateCcw, Check, X, AlertTriangle, SwitchCamera } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCapture: (file: File) => void;
}

/**
 * Opens the device camera (rear camera preferred on phones), shows a live
 * preview, and lets the user capture a still photo directly — no need to
 * take a photo in another app and then upload it. Falls back to a clear
 * error state if the camera is unavailable or permission is denied, since
 * getUserMedia requires HTTPS (or localhost) and explicit user permission.
 */
export function CameraCapture({ open, onOpenChange, onCapture }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const startStream = async () => {
    setError(null);
    setReady(false);
    stopStream();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setReady(true);
      }
    } catch (err) {
      const message =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access in your browser settings and try again."
          : err instanceof DOMException && err.name === "NotFoundError"
            ? "No camera was found on this device."
            : "Couldn't access the camera. You can still upload a photo from your device instead.";
      setError(message);
    }
  };

  // Start the camera whenever the dialog opens (or the facing mode is switched),
  // and always release the camera when it closes — leaving it running in the
  // background after the modal is closed would be a real privacy problem.
  useEffect(() => {
    if (open && !capturedUrl) startStream();
    if (!open) {
      stopStream();
      setCapturedUrl(null);
      setError(null);
    }
    return () => stopStream();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, facingMode]);

  const capture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setCapturedUrl(canvas.toDataURL("image/jpeg", 0.92));
    stopStream();
  };

  const retake = () => {
    setCapturedUrl(null);
    startStream();
  };

  const confirm = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `captured-${Date.now()}.jpg`, { type: "image/jpeg" });
        onCapture(file);
        onOpenChange(false);
      },
      "image/jpeg",
      0.92
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-lamplight" /> Take a photo
          </DialogTitle>
        </DialogHeader>

        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-night">
          {error ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
              <AlertTriangle className="h-6 w-6 text-lost" />
              <p className="text-sm text-white/80">{error}</p>
            </div>
          ) : capturedUrl ? (
            <img src={capturedUrl} alt="Captured preview" className="h-full w-full object-cover" />
          ) : (
            <>
              <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
              {!ready && (
                <div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">
                  Starting camera...
                </div>
              )}
            </>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          {capturedUrl ? (
            <>
              <Button type="button" variant="outline" onClick={retake} className="flex-1">
                <RotateCcw className="h-4 w-4" /> Retake
              </Button>
              <Button type="button" onClick={confirm} className="flex-1">
                <Check className="h-4 w-4" /> Use this photo
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="ghost" size="icon" onClick={() => onOpenChange(false)} aria-label="Cancel">
                <X className="h-4 w-4" />
              </Button>
              <Button type="button" onClick={capture} disabled={!ready || !!error} className="flex-1">
                <Camera className="h-4 w-4" /> Capture
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setFacingMode((m) => (m === "environment" ? "user" : "environment"))}
                aria-label="Switch camera"
              >
                <SwitchCamera className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
