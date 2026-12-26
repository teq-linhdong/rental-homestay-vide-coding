"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AdminBranch, AdminRoom } from "@/features/admin-rooms/api/rooms";
import { RoomForm } from "@/features/admin-rooms/components/room-form";
import { RoomImages, type ImageDraftState } from "@/features/admin-rooms/components/room-images";

// Khai báo ngoài component để chỉ focus một lần khi nút hiện ra.
function focusOnMount(node: HTMLButtonElement | null) {
  node?.focus();
}

function scrollIntoViewOnMount(node: HTMLDivElement | null) {
  node?.scrollIntoView({ block: "nearest" });
}

type RoomEditDialogProps = {
  branches: AdminBranch[];
  room: AdminRoom;
  onSaved: () => void;
  onClose: () => void;
};

/**
 * Hộp thoại sửa phòng. Còn ảnh chưa tải thì hỏi trước khi đóng và không đóng sau khi lưu;
 * đang tải thì không đóng được.
 */
export function RoomEditDialog({ branches, room, onSaved, onClose }: RoomEditDialogProps) {
  const [tab, setTab] = useState("info");
  const [images, setImages] = useState<ImageDraftState>({ pending: 0, progress: null });
  const [closeRequested, setCloseRequested] = useState(false);
  const [savedWithPending, setSavedWithPending] = useState(false);

  const isUploading = images.progress !== null;
  const hasDraft = images.pending > 0 || isUploading;
  // "Lưu" trả về sau một lúc: phải đọc trạng thái lúc đó, không phải lúc bấm.
  const hasDraftRef = useRef(false);

  const handleImagesChange = useCallback((state: ImageDraftState) => {
    setImages(state);
    hasDraftRef.current = state.pending > 0 || state.progress !== null;
    // Tải xong: hết ảnh chờ thì bỏ yêu cầu đóng; còn ảnh lỗi thì giữ, để hỏi có bỏ không.
    if (state.progress === null) {
      setCloseRequested((requested) => requested && state.pending > 0);
    }
    if (state.pending === 0) setSavedWithPending(false);
  }, []);

  // Tải lại trang hoặc đóng tab: dùng hộp hỏi của trình duyệt.
  useEffect(() => {
    if (!hasDraft) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasDraft]);

  function requestClose() {
    if (hasDraft) setCloseRequested(true);
    else onClose();
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) requestClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Sửa phòng {room.code}</DialogTitle>
          <DialogDescription className="sr-only">
            Sửa thông tin và giá của phòng {room.code}
          </DialogDescription>
        </DialogHeader>

        {closeRequested && isUploading ? (
          <div
            role="status"
            ref={scrollIntoViewOnMount}
            className="rounded-xl border border-border p-3"
          >
            <p className="text-sm font-semibold">{images.progress}</p>
            <p className="text-sm text-muted-foreground">Chờ tải xong rồi đóng.</p>
          </div>
        ) : null}

        {closeRequested && !isUploading && images.pending > 0 ? (
          <div
            role="group"
            aria-label="Xác nhận bỏ ảnh chưa tải"
            className="flex flex-col gap-2 rounded-xl border border-destructive p-3"
          >
            <p className="text-sm font-semibold">Bỏ {images.pending} ảnh chưa tải lên?</p>
            <p className="text-sm text-muted-foreground">Ảnh đã chọn và mô tả đã nhập sẽ mất.</p>
            <div className="flex flex-wrap justify-between gap-2">
              <Button type="button" variant="destructive" onClick={onClose}>
                Bỏ ảnh và đóng
              </Button>
              <Button
                type="button"
                // Đưa bàn phím tới lựa chọn an toàn; cũng cuộn tới câu hỏi nếu đang ở cuối hộp thoại.
                ref={focusOnMount}
                onClick={() => setCloseRequested(false)}
              >
                Ở lại
              </Button>
            </div>
          </div>
        ) : null}

        {savedWithPending && !closeRequested && images.pending > 0 ? (
          <div role="status" className="rounded-xl border border-border p-3">
            <p className="text-sm font-semibold">Đã lưu thông tin phòng.</p>
            <p className="text-sm text-muted-foreground">
              Còn {images.pending} ảnh chưa tải lên. Tải lên hoặc bỏ ảnh trước khi đóng.
            </p>
          </div>
        ) : null}

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="info">Thông tin và giá</TabsTrigger>
            <TabsTrigger value="images">Ảnh ({room.imageCount})</TabsTrigger>
          </TabsList>
          {/* Giữ form khi chuyển tab để không mất phần đang sửa. */}
          <TabsContent value="info" forceMount className="data-[state=inactive]:hidden">
            <RoomForm
              mode="edit"
              branches={branches}
              room={room}
              onSaved={() => {
                onSaved();
                if (!hasDraftRef.current) {
                  onClose();
                  return;
                }
                setSavedWithPending(true);
                setTab("images");
              }}
            />
          </TabsContent>
          {/* Giữ cả tab Ảnh: không mất ảnh đang chờ và tiến độ tải. */}
          <TabsContent value="images" forceMount className="data-[state=inactive]:hidden">
            <RoomImages slug={room.slug} onDraftChange={handleImagesChange} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
