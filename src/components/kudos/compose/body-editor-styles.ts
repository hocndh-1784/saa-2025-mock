import { composeFieldText } from "./compose-styles";

const box = `relative -mt-px min-h-[200px] rounded-b-(--saa-radius-8) border border-(--saa-color-border) bg-white px-6 py-4 font-normal break-words whitespace-pre-wrap focus-visible:outline-(--saa-color-button-primary-text) ${composeFieldText}`;
const content =
  "[&_a]:underline [&_b]:font-bold [&_blockquote]:border-l-4 [&_blockquote]:border-(--saa-color-border) [&_blockquote]:pl-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_strong]:font-bold";
const placeholder =
  "data-[empty=true]:before:pointer-events-none data-[empty=true]:before:absolute data-[empty=true]:before:inset-x-6 data-[empty=true]:before:top-4 data-[empty=true]:before:text-(--saa-color-text-secondary-2) data-[empty=true]:before:content-[attr(data-placeholder)]";

export const bodyEditorRegion = `focus-ring-inside ${box} ${content} ${placeholder}`;
