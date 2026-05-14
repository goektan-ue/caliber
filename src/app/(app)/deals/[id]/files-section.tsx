"use client";

import { useRef, useState, useTransition } from "react";
import { FileText, Trash2, Upload } from "lucide-react";

import { uploadDealFile, deleteDealFile, getSignedFileUrl } from "@/lib/actions/files";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FileItem {
  id: string;
  filename: string;
  storage_path: string;
  size_bytes: number | null;
  mime_type: string | null;
  created_at: string;
}

interface Props {
  dealId: string;
  files: FileItem[];
}

export function FilesSection({ dealId, files }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, startUpload] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.set("deal_id", dealId);
    fd.set("file", file);
    startUpload(async () => {
      setError(null);
      const result = await uploadDealFile(fd);
      if (!result.ok) setError(result.error);
      if (inputRef.current) inputRef.current.value = "";
    });
  }

  async function handleDelete(fileId: string) {
    if (confirmDeleteId !== fileId) {
      setConfirmDeleteId(fileId);
      setTimeout(() => setConfirmDeleteId((cur) => (cur === fileId ? null : cur)), 3000);
      return;
    }
    setDeletingId(fileId);
    const fd = new FormData();
    fd.set("file_id", fileId);
    await deleteDealFile(fd);
    setDeletingId(null);
    setConfirmDeleteId(null);
  }

  async function handleOpen(storagePath: string) {
    const url = await getSignedFileUrl(storagePath);
    if (url) window.open(url, "_blank");
  }

  return (
    <div className="space-y-2">
      {files.length > 0 ? (
        <div className="space-y-1">
          {files.map((f) => (
            <div
              key={f.id}
              className="hover:bg-muted/40 group flex items-center justify-between gap-2 rounded-md p-1.5 text-xs"
            >
              <button
                type="button"
                onClick={() => handleOpen(f.storage_path)}
                className="flex min-w-0 items-center gap-2 text-left"
              >
                <FileText className="text-muted-foreground size-3.5 shrink-0" />
                <span className="truncate">{f.filename}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(f.id)}
                className={cn(
                  "rounded p-1 transition",
                  confirmDeleteId === f.id
                    ? "bg-destructive/15 text-destructive opacity-100"
                    : "hover:bg-destructive/10 hover:text-destructive opacity-0 group-hover:opacity-100",
                )}
                aria-label="Delete file"
                disabled={deletingId === f.id}
                title={confirmDeleteId === f.id ? "Click again to confirm" : "Delete"}
              >
                <Trash2 className="size-3" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground rounded-md border border-dashed px-3 py-4 text-center text-xs">
          No files yet.
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        onChange={handleSelect}
        className="hidden"
        disabled={isUploading}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full text-xs"
        onClick={() => inputRef.current?.click()}
        disabled={isUploading}
      >
        <Upload className="size-3.5" />
        {isUploading ? "Uploading…" : "Upload file"}
      </Button>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
