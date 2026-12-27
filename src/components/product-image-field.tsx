"use client";

import Image from "next/image";
import { ImagePlus, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { ApiError, productImageUrl, uploadProductImage } from "@/lib/api";
import { Button, ErrorState } from "@/components/ui";
import { useFeedback } from '@/components/feedback';

const MAX_SIZE = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ProductImageField({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { confirm } = useFeedback();
  const [preview, setPreview] = useState<string | null>(productImageUrl(value));
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function select(file?: File) {
    if (!file) return;
    setError("");
    if (!TYPES.includes(file.type)) {
      setError("Only JPEG, PNG, and WebP images are allowed.");
      return;
    }
    if (file.size > MAX_SIZE) {
      setError("Image must be 5 MB or smaller.");
      return;
    }
    setPreview(URL.createObjectURL(file));
    setProgress(1);
    try {
      const uploaded = await uploadProductImage(file, setProgress);
      onChange(uploaded.url);
      setProgress(100);
    } catch (cause) {
      setProgress(0);
      setPreview(productImageUrl(value));
      setError(
        cause instanceof ApiError ? cause.message : "Image upload failed.",
      );
    }
  }
  async function remove() {
    if (!(await confirm({ title: 'Remove product image?', message: 'Save the product to apply this change.', confirmLabel: 'Remove image', destructive: true })))
      return;
    setError("");
    setProgress(0);
    setPreview(null);
    onChange(null);
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-slate-700">Product image</p>
        <span className="text-xs text-slate-400">
          JPEG, PNG or WebP · max 5 MB
        </span>
      </div>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void select(event.dataTransfer.files[0]);
        }}
        className={`relative overflow-hidden rounded-2xl border-2 border-dashed p-3 transition ${dragging ? "border-cyan-500 bg-cyan-50" : "border-slate-200 bg-slate-50"}`}
      >
        <div className="flex min-h-36 items-center gap-4">
          {preview ? (
            <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-xl bg-white">
              <Image
                src={preview}
                alt="Product preview"
                fill
                sizes="128px"
                className="object-cover"
                unoptimized
              />
            </div>
          ) : (
            <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl bg-white text-slate-300">
              <ImagePlus size={34} />
            </div>
          )}
          <div className="space-y-2">
            <p className="text-sm font-bold text-slate-700">
              {preview ? "Replace this image" : "Add a product image"}
            </p>
            <p className="text-xs text-slate-400">
              Drag and drop, or choose a file.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => input.current?.click()}
              >
                <UploadCloud size={15} className="mr-2 inline" />
                Choose image
              </Button>
              {preview && (
                <Button type="button" variant="danger" onClick={remove}>
                  <Trash2 size={15} className="mr-2 inline" />
                  Remove
                </Button>
              )}
            </div>
          </div>
        </div>
        {progress > 0 && progress < 100 && (
          <div className="mt-2">
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-cyan-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-1 text-right text-xs text-slate-400">
              Uploading {progress}%
            </p>
          </div>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          void select(event.target.files?.[0]);
          event.currentTarget.value = "";
        }}
      />
      {error && <ErrorState message={error} />}
    </div>
  );
}
