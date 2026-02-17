"use client";

import { useRef, useState } from "react";
import type { ImageBlock as ImageBlockType } from "@/types/framework-lesson";
import { uploadFrameworkLessonImage } from "@/lib/firebase/storage-framework-lessons";

interface Props {
  block: ImageBlockType;
  onChange: (url: string, alt?: string) => void;
  onDelete: () => void;
  userId: string;
  lessonId: string;
}

export function BlockImage({ block, onChange, onDelete, userId, lessonId }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    setUploading(true);
    try {
      const url = await uploadFrameworkLessonImage(userId, lessonId, file);
      onChange(url, block.alt);
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="group relative rounded-lg border border-zinc-700 bg-zinc-900/50 p-3">
      <div className="flex flex-col gap-2">
        <input
          type="url"
          value={block.url}
          onChange={(e) => onChange(e.target.value, block.alt)}
          placeholder="Image URL or upload below"
          className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-300 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-amber-500/50"
        />
        <input
          type="text"
          value={block.alt ?? ""}
          onChange={(e) => onChange(block.url, e.target.value || undefined)}
          placeholder="Alt text (optional)"
          className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-300 placeholder-zinc-500 focus:outline-none"
        />
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="rounded border border-zinc-600 px-3 py-1.5 text-xs text-zinc-400 hover:bg-zinc-800 disabled:opacity-50"
          >
            {uploading ? "Uploading…" : "Upload image"}
          </button>
        </div>
      </div>
      {block.url && (
        <div className="mt-2 overflow-hidden rounded border border-zinc-800">
          <img
            src={block.url}
            alt={block.alt ?? ""}
            className="max-h-48 w-full object-contain"
          />
        </div>
      )}
      <button
        type="button"
        onClick={onDelete}
        className="absolute right-2 top-2 rounded p-1 text-zinc-500 opacity-0 hover:bg-zinc-800 hover:text-red-400 group-hover:opacity-100"
        aria-label="Delete block"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}
