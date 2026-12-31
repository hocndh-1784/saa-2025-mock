import { Fragment, type ReactNode } from "react";

import {
  readKudoBodyLeniently,
  type ReadableKudoBlock,
  type ReadableKudoInline,
} from "./read-kudo-body-leniently";

export type KudoBodyProps = {
  body: unknown;
};

function renderInline(inline: ReadableKudoInline, key: number): ReactNode {
  if (inline.kind === "mention") {
    return <span key={key}>{`@${inline.label}`}</span>;
  }
  let content: ReactNode = inline.text;
  if (inline.strike) {
    content = <s>{content}</s>;
  }
  if (inline.italic) {
    content = <em>{content}</em>;
  }
  if (inline.bold) {
    content = <strong>{content}</strong>;
  }
  if (inline.href !== null) {
    content = (
      <a href={inline.href} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    );
  }
  return <Fragment key={key}>{content}</Fragment>;
}

function renderBlock(block: ReadableKudoBlock, key: number): ReactNode {
  if (block.kind === "paragraph") {
    return <p key={key}>{block.content.map(renderInline)}</p>;
  }
  if (block.kind === "blockquote") {
    return <blockquote key={key}>{block.content.map(renderBlock)}</blockquote>;
  }
  return (
    <ol key={key}>
      {block.items.map((item, index) => (
        <li key={index}>{item.map(renderBlock)}</li>
      ))}
    </ol>
  );
}

export function KudoBody({ body }: KudoBodyProps) {
  const blocks = readKudoBodyLeniently(body);
  if (blocks.length === 0) {
    return null;
  }
  return <>{blocks.map(renderBlock)}</>;
}
