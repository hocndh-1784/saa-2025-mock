import { useCallback, useEffect, useRef, useState } from "react";

import { sendKudoLimits } from "../../../features/kudos/send-kudo-schema";
import { validateImageFile } from "../../../features/kudos/validate-image-file";
import type { ComposeActionHandlers } from "./compose-copy";
import type { ComposeErrorCode } from "./compose-error-message";
import type { ComposeImage } from "./image-thumbnail-list";

export type ComposeImages = {
  images: ComposeImage[];
  isUploading: boolean;
  error: ComposeErrorCode | null;
  addFiles: (files: File[]) => void;
  remove: (path: string) => void;
  clearError: () => void;
};

/**
 * The pictures of one kudos. A file is checked in the browser, then uploaded
 * alone in one action call, and shows as a thumbnail once the server took it.
 * A removed picture leaves the form only: its file stays in the bucket.
 */
export function useComposeImages(upload: ComposeActionHandlers["uploadImage"]): ComposeImages {
  const [images, setImages] = useState<ComposeImage[]>([]);
  const [uploadsRunning, setUploadsRunning] = useState(0);
  const [error, setError] = useState<ComposeErrorCode | null>(null);
  const held = useRef<ComposeImage[]>([]);
  const slotsTaken = useRef(0);
  const isOpen = useRef(true);

  const uploadOne = useCallback(
    async (file: File): Promise<ComposeErrorCode | null> => {
      const checked = await validateImageFile(file);
      if (!checked.ok) {
        return checked.code;
      }
      const formData = new FormData();
      formData.set("file", file);
      const result = await upload(formData).catch(() => ({ ok: false as const, error: "upload_failed" as const }));
      if (!result.ok) {
        return result.error;
      }
      if (isOpen.current) {
        held.current = [...held.current, { path: result.data.path, previewUrl: URL.createObjectURL(file) }];
        setImages(held.current);
      }
      return null;
    },
    [upload],
  );

  const addFiles = useCallback(
    (files: File[]) => {
      const run = async () => {
        for (const file of files) {
          if (slotsTaken.current >= sendKudoLimits.imagesMax) {
            setError("too_many_images");
            return;
          }
          slotsTaken.current += 1;
          const failure = await uploadOne(file).catch((): ComposeErrorCode => "upload_failed");
          if (failure !== null) {
            slotsTaken.current -= 1;
            setError(failure);
          }
        }
      };
      setError(null);
      setUploadsRunning((count) => count + 1);
      void run().finally(() => setUploadsRunning((count) => count - 1));
    },
    [uploadOne],
  );

  const remove = useCallback((path: string) => {
    const removed = held.current.find((image) => image.path === path);
    if (!removed) {
      return;
    }
    URL.revokeObjectURL(removed.previewUrl);
    slotsTaken.current -= 1;
    held.current = held.current.filter((image) => image !== removed);
    setImages(held.current);
  }, []);

  const releaseAll = useCallback(() => {
    isOpen.current = false;
    held.current.forEach((image) => URL.revokeObjectURL(image.previewUrl));
  }, []);

  useEffect(() => {
    // Strict Mode runs the cleanup once before the form is used.
    isOpen.current = true;
    return releaseAll;
  }, [releaseAll]);

  const clearError = useCallback(() => setError(null), []);

  return { images, isUploading: uploadsRunning > 0, error, addFiles, remove, clearError };
}
