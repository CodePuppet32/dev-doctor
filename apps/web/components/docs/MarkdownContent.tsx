import type { ReactNode } from "react";
import { CodeBlock } from "@/components/docs/CodeBlock";
import type { MarkdownBlock } from "@/lib/docs/markdown";
import { tokenizeInline } from "@/lib/docs/markdown";

interface MarkdownContentProps {
  blocks: MarkdownBlock[];
  sourcePath: string;
}

export function MarkdownContent({ blocks, sourcePath }: MarkdownContentProps) {
  return (
    <article className="markdown-content">
      {blocks.map((block, index) => renderBlock(block, sourcePath, index))}
    </article>
  );
}

function renderBlock(
  block: MarkdownBlock,
  sourcePath: string,
  index: number,
): ReactNode {
  switch (block.type) {
    case "blockquote":
      return (
        <aside
          className={`docs-callout ${block.kind}`}
          key={`${block.type}-${index}`}
        >
          {block.title ? <strong>{block.title}</strong> : null}
          <p>{renderInline(block.content.replace(/\n+/g, " "), sourcePath)}</p>
        </aside>
      );
    case "code":
      return (
        <CodeBlock
          code={block.code}
          key={`${block.type}-${index}`}
          language={block.language}
        />
      );
    case "heading": {
      const HeadingTag = `h${block.depth}` as keyof JSX.IntrinsicElements;
      return (
        <HeadingTag id={block.id} key={`${block.type}-${block.id}`}>
          {block.text}
        </HeadingTag>
      );
    }
    case "hr":
      return <hr key={`${block.type}-${index}`} />;
    case "image":
      return block.src ? (
        <figure key={`${block.type}-${index}`}>
          <img alt={block.alt} src={block.src} />
          {block.alt ? <figcaption>{block.alt}</figcaption> : null}
        </figure>
      ) : null;
    case "list": {
      const ListTag = block.ordered ? "ol" : "ul";
      return (
        <ListTag key={`${block.type}-${index}`}>
          {block.items.map((item, itemIndex) => (
            <li key={`${item}-${itemIndex}`}>
              {renderInline(item, sourcePath)}
            </li>
          ))}
        </ListTag>
      );
    }
    case "paragraph":
      return (
        <p key={`${block.type}-${index}`}>
          {renderInline(block.text, sourcePath)}
        </p>
      );
    case "table":
      return (
        <div className="docs-table-wrap" key={`${block.type}-${index}`}>
          <table>
            <thead>
              <tr>
                {block.headers.map((header, headerIndex) => (
                  <th key={`${header}-${headerIndex}`}>
                    {renderInline(header, sourcePath)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={`row-${rowIndex}`}>
                  {block.headers.map((_, cellIndex) => (
                    <td key={`cell-${rowIndex}-${cellIndex}`}>
                      {renderInline(row[cellIndex] ?? "", sourcePath)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

function renderInline(text: string, sourcePath: string): ReactNode[] {
  return tokenizeInline(text, sourcePath).map((token, index) => {
    switch (token.type) {
      case "bold":
        return <strong key={`${token.type}-${index}`}>{token.text}</strong>;
      case "code":
        return <code key={`${token.type}-${index}`}>{token.text}</code>;
      case "link":
        return (
          <a
            href={token.href}
            key={`${token.type}-${index}`}
            rel={token.external ? "noreferrer" : undefined}
            target={token.external ? "_blank" : undefined}
          >
            {token.text}
          </a>
        );
      case "text":
        return token.text;
    }
  });
}
