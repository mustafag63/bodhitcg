"use client";

import Image from "@tiptap/extension-image";
import { type Editor, EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, LoaderCircle, Redo2, Undo2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RichNode } from "@/lib/rich-text";
import { uploadImage } from "@/lib/upload-images";

/** A small text editor. It can only make what the site can show. */
export function RichTextEditor({
  label,
  value,
  onChange,
  onBusyChange,
}: {
  label: string;
  value: RichNode | null;
  onChange: (value: RichNode) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, defaultProtocol: "https", protocols: ["mailto", "tel"] },
      }),
      Image,
    ],
    content: value,
    // The server cannot draw the editor.
    immediatelyRender: false,
    editorProps: { attributes: { role: "textbox", "aria-multiline": "true", "aria-label": label, class: "rich-text min-h-48 p-4 outline-none" } },
    // A plain copy: the editor's own objects lose their details on the way to the server.
    onUpdate: ({ editor }) => onChange(JSON.parse(JSON.stringify(editor.getJSON()))),
  });

  return (
    <div className="rounded-lg border border-input bg-card focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
      {editor ? <Toolbar editor={editor} onBusyChange={onBusyChange} /> : <div className="h-12 border-b" />}
      <EditorContent editor={editor} className="min-h-48" />
    </div>
  );
}

function Toolbar({ editor, onBusyChange }: { editor: Editor; onBusyChange: (busy: boolean) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      bullets: e.isActive("bulletList"),
      numbers: e.isActive("orderedList"),
      link: e.isActive("link"),
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });
  const run = () => editor.chain().focus();

  const buttons = [
    { label: "Large heading", icon: Heading2, active: on.h2, act: () => run().toggleHeading({ level: 2 }).run() },
    { label: "Small heading", icon: Heading3, active: on.h3, act: () => run().toggleHeading({ level: 3 }).run() },
    { label: "Bold", icon: Bold, active: on.bold, act: () => run().toggleBold().run() },
    { label: "Italic", icon: Italic, active: on.italic, act: () => run().toggleItalic().run() },
    { label: "Bullet list", icon: List, active: on.bullets, act: () => run().toggleBulletList().run() },
    { label: "Numbered list", icon: ListOrdered, active: on.numbers, act: () => run().toggleOrderedList().run() },
    { label: "Link", icon: Link2, active: on.link, act: () => setLink(editor.getAttributes("link").href ?? "") },
  ];

  function applyLink() {
    const url = (link ?? "").trim();
    if (!url) run().extendMarkRange("link").unsetLink().run();
    else {
      const href = /^([a-z]+:|\/)/i.test(url) ? url : `https://${url}`;
      // Without a selection there is no text to make clickable, so the address itself is added.
      if (editor.state.selection.empty && !on.link) {
        run().insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href } }] }).run();
      } else run().extendMarkRange("link").setLink({ href }).run();
    }
    setLink(null);
  }

  async function addPhoto(photo: File) {
    setUploading(true);
    onBusyChange(true);
    try {
      const { url, width, height } = await uploadImage(photo);
      run().setImage({ src: url, width, height }).run();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The upload failed. Try again.", { duration: 8000 });
    }
    setUploading(false);
    onBusyChange(false);
  }

  const tool = "grid size-11 place-items-center rounded-md hover:bg-muted disabled:opacity-40 aria-pressed:bg-ink aria-pressed:text-white md:size-9";
  return (
    <div className="border-b p-1">
      {/* Keeps the cursor in the text, and the keyboard of a phone open. */}
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap" onMouseDown={(event) => event.preventDefault()}>
        {buttons.map(({ label, icon: Icon, active, act }) => (
          <button key={label} type="button" title={label} aria-label={label} aria-pressed={active} onClick={act} className={tool}>
            <Icon className="size-5" aria-hidden />
          </button>
        ))}
        <button type="button" title="Add photo" aria-label="Add photo" disabled={uploading} onClick={() => file.current?.click()} className={tool}>
          {uploading ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <ImagePlus className="size-5" aria-hidden />}
        </button>
        <button type="button" title="Undo" aria-label="Undo" disabled={!on.undo} onClick={() => run().undo().run()} className={`${tool} ml-auto`}>
          <Undo2 className="size-5" aria-hidden />
        </button>
        <button type="button" title="Redo" aria-label="Redo" disabled={!on.redo} onClick={() => run().redo().run()} className={tool}>
          <Redo2 className="size-5" aria-hidden />
        </button>
      </div>
      {link !== null && (
        <div className="flex gap-2 p-1">
          <Input
            aria-label="Web address for the link"
            placeholder="https://..."
            inputMode="url"
            autoCapitalize="none"
            autoFocus
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              applyLink();
            }}
          />
          <Button type="button" onClick={applyLink}>{link.trim() || !on.link ? "Add link" : "Remove link"}</Button>
        </div>
      )}
      <input
        ref={file}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-label="Photo in the text"
        onChange={(event) => {
          const photo = event.target.files?.[0];
          event.target.value = "";
          if (photo) void addPhoto(photo);
        }}
      />
    </div>
  );
}
