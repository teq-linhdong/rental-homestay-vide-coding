"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingArea, Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { paths } from "@/config/paths";
import {
  deleteAdminRoomImage,
  listAdminRoomImages,
  reorderAdminRoomImages,
  uploadAdminRoomImage,
  type AdminRoomImage,
} from "@/features/admin-rooms/api/room-images";
import {
  ACCEPT_ATTRIBUTE,
  formatMegabytes,
  imageFileError,
  MAX_ALT_LENGTH,
  moveItem,
} from "@/features/admin-rooms/utils/room-image";

type PendingImage = { key: number; file: File; alt: string };

/** Phần chưa lưu của tab Ảnh: số ảnh chờ và tiến độ tải (null khi không tải). */
export type ImageDraftState = { pending: number; progress: string | null };

/** Ảnh của một phòng: tải lên, đổi thứ tự, xóa. Mỗi thao tác được lưu ngay. */
export function RoomImages({
  slug,
  onDraftChange,
}: {
  slug: string;
  onDraftChange?: (state: ImageDraftState) => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const queryKey = ["admin-room-images", slug];
  const query = useQuery({ queryKey, queryFn: () => listAdminRoomImages(slug) });

  const [pending, setPending] = useState<PendingImage[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);
  const [progress, setProgress] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const nextKey = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onDraftChange?.({ pending: pending.length, progress });
  }, [onDraftChange, pending.length, progress]);

  // Thả file trượt ra ngoài khung thì trình duyệt mở file và rời trang, mất phần đang làm.
  useEffect(() => {
    function blockStrayFile(event: globalThis.DragEvent) {
      // Khung thả đã tự xử lý (defaultPrevented); kéo chữ hay liên kết thì để mặc định.
      if (event.defaultPrevented || !event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "none";
    }

    window.addEventListener("dragover", blockStrayFile);
    window.addEventListener("drop", blockStrayFile);
    return () => {
      window.removeEventListener("dragover", blockStrayFile);
      window.removeEventListener("drop", blockStrayFile);
    };
  }, []);

  const result = query.data;
  if (result?.status === "unauthorized") router.replace(paths.adminLogin);

  const images = result?.status === "ok" ? result.data : [];
  const isBusy = progress !== null || isSaving;

  function addFiles(files: Iterable<File>) {
    const accepted: PendingImage[] = [];
    const errors: string[] = [];

    for (const file of files) {
      const error = imageFileError(file);
      if (error) errors.push(`${file.name}: ${error}`);
      else accepted.push({ key: nextKey.current++, file, alt: "" });
    }

    setPending((current) => [...current, ...accepted]);
    setRejected(errors);
  }

  function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    addFiles(event.target.files ?? []);
    // Cho phép chọn lại đúng file vừa bỏ.
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!isBusy) addFiles(event.dataTransfer.files);
  }

  function handleAltChange(key: number, alt: string) {
    setPending((current) => current.map((item) => (item.key === key ? { ...item, alt } : item)));
  }

  function handleDiscard(key: number) {
    setPending((current) => current.filter((item) => item.key !== key));
  }

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey }),
      // Cột số ảnh ở danh sách phòng.
      queryClient.invalidateQueries({ queryKey: ["admin-rooms"] }),
    ]);
  }

  function fail(status: string, title: string) {
    if (status === "unauthorized") router.replace(paths.adminLogin);
    else notify({ tone: "error", title });
  }

  // Gửi lần lượt từng ảnh; ảnh lỗi ở lại danh sách để thử lại.
  async function handleUpload() {
    const queue = pending;
    let uploaded = 0;

    for (const [index, item] of queue.entries()) {
      setProgress(`Đang tải ${index + 1}/${queue.length}…`);
      const upload = await uploadAdminRoomImage(slug, item.file, item.alt.trim());

      if (upload.status !== "ok") {
        fail(upload.status, `Không tải được ${item.file.name}. Kiểm tra file rồi thử lại.`);
        break;
      }

      uploaded += 1;
      handleDiscard(item.key);
    }

    await refresh();
    setProgress(null);
    if (uploaded > 0) notify({ tone: "success", title: `Đã tải lên ${uploaded} ảnh.` });
  }

  async function handleMove(index: number, offset: -1 | 1) {
    setIsSaving(true);
    const order = moveItem(images, index, offset).map((image) => image.id);
    const reorder = await reorderAdminRoomImages(slug, order);
    if (reorder.status !== "ok") fail(reorder.status, "Không đổi được thứ tự. Thử lại.");

    await refresh();
    setIsSaving(false);
  }

  async function handleDelete(id: number) {
    setIsSaving(true);
    setDeletingId(id);
    const removal = await deleteAdminRoomImage(slug, id);
    if (removal.status === "ok") notify({ tone: "success", title: "Đã xóa ảnh." });
    else fail(removal.status, "Không xóa được ảnh. Thử lại.");

    await refresh();
    setConfirmingId(null);
    setDeletingId(null);
    setIsSaving(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border p-4 text-center"
      >
        {result?.status === "ok" && images.length === 0 ? (
          <p className="font-medium">Phòng chưa có ảnh</p>
        ) : null}
        <input
          ref={fileInput}
          type="file"
          multiple
          accept={ACCEPT_ATTRIBUTE}
          aria-label="Chọn file ảnh"
          className="sr-only"
          tabIndex={-1}
          disabled={isBusy}
          onChange={handleSelect}
        />
        <Button type="button" disabled={isBusy} onClick={() => fileInput.current?.click()}>
          Chọn ảnh để tải lên
        </Button>
        <p className="text-xs text-muted-foreground">
          JPG, PNG hoặc WebP, tối đa 5 MB mỗi ảnh. Chọn được nhiều ảnh, hoặc kéo thả vào đây.
        </p>
      </div>

      {rejected.length > 0 ? (
        <ul
          role="alert"
          className="rounded-xl border border-destructive p-3 text-sm text-destructive"
        >
          {rejected.map((message, index) => (
            <li key={`${index}-${message}`}>{message}</li>
          ))}
        </ul>
      ) : null}

      {pending.length > 0 ? (
        <section aria-label="Ảnh chờ tải lên" className="flex flex-col gap-3">
          {pending.map((item) => (
            <div key={item.key} className="flex flex-col gap-2 rounded-xl border border-border p-3">
              <span className="text-sm font-medium break-all">
                {item.file.name} · {formatMegabytes(item.file.size)}
              </span>
              <Label htmlFor={`image-alt-${item.key}`}>Mô tả ảnh (không bắt buộc)</Label>
              <div className="flex gap-2">
                <Input
                  id={`image-alt-${item.key}`}
                  value={item.alt}
                  maxLength={MAX_ALT_LENGTH}
                  disabled={isBusy}
                  onChange={(event) => handleAltChange(item.key, event.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={isBusy}
                  aria-label={`Bỏ ${item.file.name}`}
                  onClick={() => handleDiscard(item.key)}
                >
                  Bỏ
                </Button>
              </div>
            </div>
          ))}
          <Button
            type="button"
            className="self-start"
            disabled={isBusy}
            onClick={() => void handleUpload()}
          >
            {progress ? <Spinner /> : null}
            {progress ?? `Tải lên ${pending.length} ảnh`}
          </Button>
        </section>
      ) : null}

      {query.isPending ? <LoadingArea label="Đang tải ảnh" /> : null}
      {result?.status === "error" || result?.status === "not_found" ? (
        <p role="alert" className="text-sm text-destructive">
          Không tải được ảnh của phòng. Thử lại sau.
        </p>
      ) : null}

      {images.length > 0 ? (
        <ul aria-label="Ảnh của phòng" className="grid gap-3 sm:grid-cols-3">
          {images.map((image, index) => (
            <ImageItem
              key={image.id}
              image={image}
              position={index + 1}
              isFirst={index === 0}
              isLast={index === images.length - 1}
              isBusy={isBusy}
              isConfirming={confirmingId === image.id}
              isDeleting={deletingId === image.id}
              onMove={(offset) => void handleMove(index, offset)}
              onAskDelete={() => setConfirmingId(image.id)}
              onCancelDelete={() => setConfirmingId(null)}
              onDelete={() => void handleDelete(image.id)}
            />
          ))}
        </ul>
      ) : null}

      <p className="text-xs text-muted-foreground">
        Ảnh đầu tiên là ảnh bìa. Tải lên, xóa và đổi thứ tự được lưu ngay, không cần bấm
        &quot;Lưu&quot;.
      </p>
    </div>
  );
}

function ImageItem({
  image,
  position,
  isFirst,
  isLast,
  isBusy,
  isConfirming,
  isDeleting,
  onMove,
  onAskDelete,
  onCancelDelete,
  onDelete,
}: {
  image: AdminRoomImage;
  position: number;
  isFirst: boolean;
  isLast: boolean;
  isBusy: boolean;
  isConfirming: boolean;
  isDeleting: boolean;
  onMove: (offset: -1 | 1) => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => void;
}) {
  const name = image.alt || `Ảnh ${position}`;

  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
      <div className="relative aspect-4/3 bg-secondary">
        <Image
          src={image.url}
          alt={name}
          fill
          sizes="(min-width: 640px) 280px, 100vw"
          className="object-cover"
        />
        {isFirst ? (
          <span className="absolute top-2 left-2 rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
            Ảnh bìa
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-2 p-2">
        <span className="truncate text-xs text-muted-foreground">{name}</span>
        {isConfirming ? (
          <div role="group" aria-label={`Xác nhận xóa ${name}`} className="flex flex-col gap-2">
            <p className="text-sm font-semibold">Xóa ảnh &quot;{name}&quot;?</p>
            <p className="text-sm">Ảnh bị xóa khỏi kho, không khôi phục được.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="destructive" disabled={isBusy} onClick={onDelete}>
                {isDeleting ? <Spinner /> : null}
                Xóa ảnh
              </Button>
              <Button type="button" variant="outline" disabled={isBusy} onClick={onCancelDelete}>
                Giữ lại
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={isBusy || isFirst}
              aria-label={`Đưa ${name} lên trước`}
              onClick={() => onMove(-1)}
            >
              <ArrowLeftIcon aria-hidden="true" className="max-sm:rotate-90" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={isBusy || isLast}
              aria-label={`Đưa ${name} ra sau`}
              onClick={() => onMove(1)}
            >
              <ArrowRightIcon aria-hidden="true" className="max-sm:rotate-90" />
            </Button>
            <Button
              type="button"
              variant="outline"
              className="ml-auto text-destructive"
              disabled={isBusy}
              aria-label={`Xóa ${name}`}
              onClick={onAskDelete}
            >
              Xóa
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}
