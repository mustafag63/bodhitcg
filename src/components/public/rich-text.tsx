import Image from "next/image";
import { Fragment, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { IMAGE_BUCKET, imageUrl } from "@/lib/images";
import { type RichNode, richText } from "@/lib/rich-text";

const LINK = "font-semibold underline decoration-accent-on-ink decoration-2 underline-offset-4";

function textLink(href: unknown, children: ReactNode): ReactNode {
  if (typeof href !== "string") return children;
  if (/^\/(?!\/)/.test(href)) {
    return <Link href={href.replace(/^\/(nl|en)(?=\/|$)/, "") || "/"} className={LINK}>{children}</Link>;
  }
  if (!/^(https?:\/\/|mailto:|tel:)/i.test(href)) return children;
  return <a href={href} target="_blank" rel="noopener" className={LINK}>{children}</a>;
}

function marked(node: RichNode): ReactNode {
  return (node.marks ?? []).reduce<ReactNode>((inside, mark) => {
    switch (mark.type) {
      case "bold":
        return <strong>{inside}</strong>;
      case "italic":
        return <em>{inside}</em>;
      case "underline":
        return <u>{inside}</u>;
      case "strike":
        return <s>{inside}</s>;
      case "link":
        return textLink(mark.attrs?.href, inside);
      default:
        return inside;
    }
  }, node.text);
}

function render(node: RichNode): ReactNode {
  const children = node.content?.map((child, i) => <Fragment key={i}>{render(child)}</Fragment>);
  switch (node.type) {
    case "text":
      return marked(node);
    case "hardBreak":
      return <br />;
    case "paragraph":
      return <p>{children}</p>;
    case "heading":
      return node.attrs?.level === 3 ? (
        <h3 className="pt-2 text-lg font-bold">{children}</h3>
      ) : (
        <h2 className="display pt-4 text-2xl">{children}</h2>
      );
    case "bulletList":
      return <ul className="list-disc space-y-1 pl-6 marker:text-muted">{children}</ul>;
    case "orderedList":
      return <ol className="list-decimal space-y-1 pl-6 marker:text-muted">{children}</ol>;
    case "listItem":
      return <li>{children}</li>;
    case "blockquote":
      return <blockquote className="border-l-4 border-line pl-4 text-muted">{children}</blockquote>;
    case "horizontalRule":
      return <hr className="border-line" />;
    case "image": {
      const { src, alt, width, height } = node.attrs ?? {};
      // Only photos that were uploaded here.
      const path = typeof src === "string" ? src.split(`/storage/v1/object/public/${IMAGE_BUCKET}/`)[1] : undefined;
      if (!path) return null;
      return (
        <Image
          src={imageUrl(path)}
          alt={typeof alt === "string" ? alt : ""}
          width={Number(width) || 1200}
          height={Number(height) || 900}
          sizes="(min-width: 768px) 42rem, 100vw"
          className="h-auto rounded-lg"
        />
      );
    }
    default:
      return children;
  }
}

/** Shows formatted text from the admin. It builds the page from known blocks, so no HTML gets through. */
export function RichText({ value, className = "" }: { value: unknown; className?: string }) {
  const doc = richText(value);
  return doc && <div className={`max-w-prose space-y-4 text-lg leading-relaxed ${className}`}>{render(doc)}</div>;
}

/** The English text, or the Dutch one while the English is empty. */
export const localizedText = (locale: string, nl: unknown, en: unknown) => (locale === "en" && richText(en)) || richText(nl);
