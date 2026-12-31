import { useRef } from "react";

import { sendKudoLimits } from "../../../features/kudos/send-kudo-schema";
import { kudoImageMimeTypes } from "../../../features/kudos/validate-image-file";
import { CloseIcon } from "../../shared/placeholder-icons";
import { PlusIcon } from "./compose-icons";
import { composeAddButton, composeFocusRing } from "./compose-styles";

/** One attached picture: its path in the bucket and an address the browser can show. */
export type ComposeImage = { path: string; previewUrl: string };

export type ImageThumbnailListProps = {
  images: readonly ComposeImage[];
  labels: {
    add: string;
    limit: string;
    thumbnail: (position: number) => string;
    remove: (position: number) => string;
  };
  onAddFiles: (files: File[]) => void;
  onRemove: (path: string) => void;
};

const acceptedTypes = kudoImageMimeTypes.join(",");

export function ImageThumbnailList({ images, labels, onAddFiles, onRemove }: ImageThumbnailListProps) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const canAdd = images.length < sendKudoLimits.imagesMax;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-4">
      {images.map((image, index) => (
        <div key={image.path} className="relative size-20 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local object address, which next/image cannot load */}
          <img
            src={image.previewUrl}
            alt={labels.thumbnail(index + 1)}
            className="size-20 rounded-[18px] border border-(--saa-color-border) bg-white object-cover"
          />
          <button
            type="button"
            aria-label={labels.remove(index + 1)}
            onClick={() => onRemove(image.path)}
            className={`absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-(--saa-color-close-button-bg) text-(--saa-color-text-secondary-1) ${composeFocusRing}`}
          >
            <CloseIcon className="size-[17px]" />
          </button>
        </div>
      ))}
      {canAdd ? (
        <>
          <input
            ref={pickerRef}
            type="file"
            accept={acceptedTypes}
            multiple
            tabIndex={-1}
            className="sr-only"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (files.length > 0) {
                onAddFiles(files);
              }
            }}
          />
          <button
            type="button"
            aria-label={labels.add}
            onClick={() => pickerRef.current?.click()}
            className={composeAddButton}
          >
            <PlusIcon />
            <span className="flex flex-col">
              <span>{labels.add.replace(/^\+\s*/, "")}</span>
              <span>{labels.limit}</span>
            </span>
          </button>
        </>
      ) : null}
    </div>
  );
}
