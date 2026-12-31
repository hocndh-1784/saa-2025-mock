"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import { cardFocusRing } from "./kudo-card-styles";

const maxCardThumbnails = 5;

export type KudoCardAttachmentsProps = {
  /** Addresses of the pictures, in order. Only the first five are shown. */
  imageUrls: readonly string[];
  /** Name of a thumbnail, followed by its number. */
  label: string;
};

type OpenPicture = { url: string; name: string };

/**
 * The thumbnails of a card and the viewer they open. The viewer is a native
 * modal dialog: Esc or a click closes it, and the focus goes back to the thumbnail.
 */
export function KudoCardAttachments({ imageUrls, label }: KudoCardAttachmentsProps) {
  const [openPicture, setOpenPicture] = useState<OpenPicture | null>(null);
  const viewerRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  const pictures = imageUrls
    .filter((url) => url !== "")
    .slice(0, maxCardThumbnails)
    .map((url, index) => ({ url, name: `${label} ${index + 1}` }));
  if (pictures.length === 0) {
    return null;
  }

  const open = (picture: OpenPicture, opener: HTMLButtonElement) => {
    openerRef.current = opener;
    setOpenPicture(picture);
    viewerRef.current?.showModal();
  };
  const handleClose = () => {
    setOpenPicture(null);
    openerRef.current?.focus();
  };

  return (
    <>
      <ul className="flex w-full flex-wrap gap-4">
        {pictures.map((picture, index) => (
          <li key={index}>
            <button
              type="button"
              aria-label={picture.name}
              onClick={(event) => open(picture, event.currentTarget)}
              className={`block size-[88px] overflow-hidden rounded-[18px] border border-(--saa-color-border) bg-(--saa-color-text-secondary-1) ${cardFocusRing}`}
            >
              <Image
                src={picture.url}
                alt=""
                width={88}
                height={88}
                unoptimized
                loading="eager"
                className="size-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      <dialog
        ref={viewerRef}
        aria-label={openPicture?.name ?? label}
        onClose={handleClose}
        onClick={() => viewerRef.current?.close()}
        className="m-auto max-h-none max-w-none cursor-zoom-out overflow-hidden bg-transparent p-0 backdrop:bg-black/80"
      >
        {openPicture === null ? null : (
          <div className="relative h-[85vh] w-[90vw]">
            <Image src={openPicture.url} alt={openPicture.name} fill unoptimized sizes="90vw" className="object-contain" />
          </div>
        )}
      </dialog>
    </>
  );
}
