import type { PrizeRecipient } from "../../../features/kudos/reference-list-queries";
import { sidebarBodyTextStyle } from "./sidebar-panel-style";
import { SidebarPersonList } from "./sidebar-person-list";

export type PrizeRecipientListProps = {
  title: string;
  /** Shown in place of the list when there is no row. */
  emptyText: string;
  recipients: readonly PrizeRecipient[];
};

export function PrizeRecipientList({ title, emptyText, recipients }: PrizeRecipientListProps) {
  return (
    <SidebarPersonList
      title={title}
      emptyText={emptyText}
      people={recipients.map((recipient) => ({
        name: recipient.name,
        avatarUrl: recipient.avatarUrl,
        detail: <p className={`text-right break-words ${sidebarBodyTextStyle}`}>{recipient.description}</p>,
      }))}
    />
  );
}
