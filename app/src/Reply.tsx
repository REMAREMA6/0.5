import { memo } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";

/** Some free models write their thinking into the answer. Keep only the answer. */
export const answer = (text: string) => text.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/^[\s\S]*?<\/think>/, "").trim();

const style = "min-w-0 break-words [&>*+*]:mt-3 [&_a]:text-accent [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-side [&_code]:px-1 [&_code]:text-sm [&_h1]:font-display [&_h1]:text-2xl [&_h2]:font-display [&_h2]:text-xl [&_h3]:font-medium [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-auto [&_pre]:rounded-lg [&_pre]:bg-side [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:block [&_table]:overflow-auto [&_td]:border [&_td]:border-line [&_td]:px-2 [&_th]:border [&_th]:border-line [&_th]:px-2 [&_ul]:list-disc [&_ul]:pl-6";

// Reading Markdown is slow work: it is done again only when the words change.
export const Reply = memo(({ text }: { text: string }) => (
  <div className={style}>
    <Markdown remarkPlugins={[gfm]} components={{ a: (p) => <a href={p.href} target="_blank" rel="noreferrer">{p.children}</a>, img: (p) => <a href={String(p.src)} target="_blank" rel="noreferrer">{p.alt || String(p.src)}</a> }}>{text}</Markdown>
  </div>
));
