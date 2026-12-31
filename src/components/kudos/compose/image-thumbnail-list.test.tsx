// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { sendKudoLimits } from "../../../features/kudos/send-kudo-schema";
import { kudoImageMimeTypes } from "../../../features/kudos/validate-image-file";
import { isShownByRole, shownByRole, shownText } from "./compose-test-queries";
import { ImageThumbnailList, type ComposeImage } from "./image-thumbnail-list";

// Screen ihQ26W78P2 (Viết Kudo), rows F and F.1 to F.5. The names of a
// thumbnail and of its "x" are a choice of the tests; the frame draws both
// without text. Paths and addresses below are made up and load nothing.

const senderId = "00000000-0000-4000-8000-000000000033";

const labels = {
  add: "+ Image",
  limit: "Tối đa 5",
  thumbnail: (position: number) => `Ảnh đính kèm ${position}`,
  remove: (position: number) => `Xóa ảnh ${position}`,
};

const imagesOf = (count: number): ComposeImage[] =>
  Array.from({ length: count }, (_, index) => ({
    path: `${senderId}/synthetic-${index + 1}.png`,
    previewUrl: `blob:synthetic-preview-${index + 1}`,
  }));

function renderList(images: ComposeImage[]) {
  const onAddFiles = vi.fn<(files: File[]) => void>();
  const onRemove = vi.fn<(path: string) => void>();
  const { container } = render(
    <ImageThumbnailList images={images} labels={labels} onAddFiles={onAddFiles} onRemove={onRemove} />,
  );
  const picker = () => container.querySelector<HTMLInputElement>('input[type="file"]:not([disabled])');
  return { onAddFiles, onRemove, picker, user: userEvent.setup() };
}

afterEach(cleanup);

describe("ImageThumbnailList (KC-7, A-16)", () => {
  it("shows one named thumbnail with its x per image, in the order given", () => {
    const images = imagesOf(3);
    renderList(images);

    images.forEach((image, index) => {
      const thumbnail = shownByRole<HTMLImageElement>("img", labels.thumbnail(index + 1));
      expect(thumbnail.getAttribute("src")).toBe(image.previewUrl);
      shownByRole("button", labels.remove(index + 1));
    });
    expect(screen.queryAllByRole("img")).toHaveLength(3);
  });

  it("reports the image whose x is pressed, and no other", async () => {
    const images = imagesOf(3);
    const { onRemove, user } = renderList(images);

    await user.click(shownByRole("button", labels.remove(2)));

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledWith(images[1].path);
  });

  it("below five shows + Image with a picker for PNG, JPEG and WebP, and reports a picked file", async () => {
    const { onAddFiles, picker, user } = renderList(imagesOf(sendKudoLimits.imagesMax - 1));
    shownByRole("button", labels.add);
    shownText(labels.limit);
    const input = picker();
    expect(input, "a file picker is rendered").not.toBeNull();
    const accepted = (input?.getAttribute("accept") ?? "").split(",").map((type) => type.trim());
    expect(accepted.sort()).toEqual([...kudoImageMimeTypes].sort());
    const file = new File(["synthetic bytes"], "synthetic.png", { type: "image/png" });

    await user.upload(input as HTMLInputElement, file);

    expect(onAddFiles).toHaveBeenCalledTimes(1);
    expect(onAddFiles).toHaveBeenCalledWith([file]);
  });

  it("at five hides + Image and leaves no picker for a sixth", () => {
    const { picker } = renderList(imagesOf(sendKudoLimits.imagesMax));

    shownByRole("img", labels.thumbnail(sendKudoLimits.imagesMax));
    expect(isShownByRole("button", labels.add)).toBe(false);
    expect(picker()).toBeNull();
  });
});
