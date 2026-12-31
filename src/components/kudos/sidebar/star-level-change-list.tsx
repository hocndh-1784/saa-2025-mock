import type { StarLevelChange } from "../../../features/kudos/reference-list-queries";
import { StarIcon } from "./sidebar-icons";
import { SidebarPersonList } from "./sidebar-person-list";

export type StarLevelSentences = readonly [string, string, string];

export type StarLevelChangeListProps = {
  title: string;
  /** Shown in place of the list when there is no row. */
  emptyText: string;
  changes: readonly StarLevelChange[];
  /** The sentence of each star level, level 1 first. It names the stars image. */
  starSentences: StarLevelSentences;
};

function StarLevelStars({ level, sentences }: { level: number; sentences: StarLevelSentences }) {
  const shown = Math.min(Math.floor(level), sentences.length);
  if (!(shown >= 1)) {
    return null;
  }
  const sentence = sentences[shown - 1];

  return (
    <span
      role="img"
      aria-label={sentence}
      title={sentence}
      className="inline-flex items-center gap-0.5 self-start text-(--saa-color-text-primary-1)"
    >
      {Array.from({ length: shown }, (_, index) => (
        <StarIcon key={index} />
      ))}
    </span>
  );
}

export function StarLevelChangeList({ title, emptyText, changes, starSentences }: StarLevelChangeListProps) {
  return (
    <SidebarPersonList
      title={title}
      emptyText={emptyText}
      people={changes.map((change) => ({
        name: change.name,
        avatarUrl: change.avatarUrl,
        detail: <StarLevelStars level={change.starLevel} sentences={starSentences} />,
      }))}
    />
  );
}
