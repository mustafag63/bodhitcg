"use client";

import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import { DragDropProvider } from "@dnd-kit/react";
import { GripVertical } from "lucide-react";
import { useRef } from "react";

type Item = { id: string };

/** Drag by the handle with mouse or finger, or focus it and use space and the arrow keys. */
export function SortableList<T extends Item>({
  items,
  onReorder,
  children,
  label,
  className,
  itemClassName,
}: {
  items: T[];
  onReorder: (items: T[]) => void;
  children: (item: T, handle: React.ReactNode) => React.ReactNode;
  label: (item: T) => string;
  className?: string;
  itemClassName?: string;
}) {
  return (
    <DragDropProvider
      onDragEnd={(event) => {
        const { source } = event.operation;
        if (event.canceled || !isSortable(source) || source.initialIndex === source.index) return;
        const next = [...items];
        const [moved] = next.splice(source.initialIndex, 1);
        next.splice(source.index, 0, moved);
        onReorder(next);
      }}
    >
      <ul className={className}>
        {items.map((item, index) => (
          <SortableItem key={item.id} id={item.id} index={index} label={label(item)} className={itemClassName}>
            {(handle) => children(item, handle)}
          </SortableItem>
        ))}
      </ul>
    </DragDropProvider>
  );
}

function SortableItem({
  id,
  index,
  label,
  className,
  children,
}: {
  id: string;
  index: number;
  label: string;
  className?: string;
  children: (handle: React.ReactNode) => React.ReactNode;
}) {
  const handleRef = useRef<HTMLButtonElement>(null);
  const { ref, isDragging } = useSortable({ id, index, handle: handleRef });

  return (
    <li ref={ref} className={`${className ?? ""} ${isDragging ? "relative z-10 shadow-lg" : ""}`}>
      {children(
        <button
          ref={handleRef}
          type="button"
          aria-label={`Move ${label}`}
          className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:bg-muted"
        >
          <GripVertical className="size-5" aria-hidden />
        </button>,
      )}
    </li>
  );
}
