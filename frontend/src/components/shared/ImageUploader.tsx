import { useCallback, useEffect, useMemo, useState } from "react";
import { UploadCloud, X, Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { CameraCapture } from "@/components/shared/CameraCapture";

interface Props {
  files: File[];
  onChange: (files: File[]) => void;
  max?: number;
}

export function ImageUploader({ files, onChange, max = 6 }: Props) {
  const [dragOver, setDragOver] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  const addFiles = useCallback(
    (list: FileList | File[] | null) => {
      if (!list) return;
      const incoming = Array.from(list).filter((f) => f.type.startsWith("image/"));
      onChange([...files, ...incoming].slice(0, max));
    },
    [files, onChange, max]
  );

  const removeAt = (idx: number) => onChange(files.filter((_, i) => i !== idx));

  // Object URLs are created once per file (not on every render) and revoked
  // when the file list changes or the component unmounts, so we don't leak
  // memory as people add/remove photos.
  const previewUrls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => {
    return () => previewUrls.forEach((url) => URL.revokeObjectURL(url));
  }, [previewUrls]);

  const atLimit = files.length >= max;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label
          onDragOver={(e) => {
            e.preventDefault();
            if (!atLimit) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (!atLimit) addFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-8 text-center transition-colors",
            dragOver && "border-lamplight bg-lamplight/5",
            atLimit && "cursor-not-allowed opacity-50"
          )}
        >
          <UploadCloud className="h-6 w-6 text-mist" />
          <p className="text-sm text-muted-foreground">
            Drag &amp; drop photos, or <span className="font-medium text-lamplight">browse</span>
          </p>
          <p className="text-xs text-mist">Up to {max} images · JPG, PNG, WEBP</p>
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={atLimit}
            className="hidden"
            onChange={(e) => addFiles(e.target.files)}
          />
        </label>

        <button
          type="button"
          disabled={atLimit}
          onClick={() => setCameraOpen(true)}
          className={cn(
            "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-8 text-center transition-colors hover:border-lamplight/60 hover:bg-lamplight/5",
            atLimit && "cursor-not-allowed opacity-50"
          )}
        >
          <Camera className="h-6 w-6 text-mist" />
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-lamplight">Take a photo</span> right now
          </p>
          <p className="text-xs text-mist">Uses your device camera</p>
        </button>
      </div>

      {files.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {files.map((f, idx) => (
            <div key={previewUrls[idx]} className="group relative aspect-square overflow-hidden rounded-lg border border-border">
              <img src={previewUrls[idx]} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="absolute right-1 top-1 rounded-full bg-night/70 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
                aria-label="Remove photo"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <CameraCapture open={cameraOpen} onOpenChange={setCameraOpen} onCapture={(file) => addFiles([file])} />

      {atLimit && <p className="text-xs text-mist">You've reached the {max}-photo limit. Remove one to add another.</p>}
    </div>
  );
}
