"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { AdminTopBar } from "@/components/admin-top-bar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { paths } from "@/config/paths";
import {
  listAdminBranches,
  listAdminRooms,
  type AdminBranch,
  type AdminRoom,
} from "@/features/admin-rooms/api/rooms";
import { BranchForm } from "@/features/admin-rooms/components/branch-form";
import { RoomForm } from "@/features/admin-rooms/components/room-form";
import { RoomImages } from "@/features/admin-rooms/components/room-images";
import { formatVnd } from "@/features/admin-rooms/utils/room-form";

/** Màn quản trị phòng và giá: cơ sở, danh sách phòng và form sửa phòng. Ẩn thay vì xóa. */
export function AdminRooms() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const branchesQuery = useQuery({ queryKey: ["admin-branches"], queryFn: listAdminBranches });
  const roomsQuery = useQuery({ queryKey: ["admin-rooms"], queryFn: listAdminRooms });
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const branchesResult = branchesQuery.data;
  const roomsResult = roomsQuery.data;

  if (branchesResult?.status === "unauthorized" || roomsResult?.status === "unauthorized") {
    router.replace(paths.adminLogin);
  }

  const branches = branchesResult?.status === "ok" ? branchesResult.data : [];
  const rooms = roomsResult?.status === "ok" ? roomsResult.data : [];
  const selected = rooms.find((room) => room.slug === selectedSlug) ?? null;
  const hasFailure =
    branchesResult?.status === "error" ||
    branchesResult?.status === "not_found" ||
    roomsResult?.status === "error" ||
    roomsResult?.status === "not_found";
  const isLoading = branchesQuery.isPending || roomsQuery.isPending;

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ["admin-branches"] });
    // Ô chọn cơ sở ở màn đơn đặt và lịch.
    void queryClient.invalidateQueries({ queryKey: ["admin-branch-options"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-rooms"] });
  }

  return (
    <>
      <AdminTopBar left="Phòng và giá" />
      <section className="flex flex-col gap-6 p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold">Phòng và giá</h1>
            <p className="text-sm text-muted-foreground">
              Phòng đang ẩn không hiện cho khách và không nhận đơn mới. Đổi giá chỉ áp dụng cho đơn
              mới.
            </p>
          </div>
          <div className="flex gap-2">
            <ActionDialog triggerLabel="Thêm cơ sở" title="Thêm cơ sở">
              {(close) => (
                <BranchForm
                  mode="create"
                  onSaved={() => {
                    refresh();
                    close();
                  }}
                />
              )}
            </ActionDialog>
            <ActionDialog
              triggerLabel="Thêm phòng"
              title="Thêm phòng"
              disabled={branches.length === 0}
            >
              {(close) => (
                <RoomForm
                  mode="create"
                  branches={branches}
                  onSaved={(room) => {
                    refresh();
                    setSelectedSlug(room.slug);
                    close();
                  }}
                />
              )}
            </ActionDialog>
          </div>
        </div>

        {isLoading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Đang tải phòng và giá…
          </p>
        ) : null}

        {hasFailure ? (
          <p role="alert" className="text-sm text-destructive">
            Không tải được phòng và giá. Thử lại sau.
          </p>
        ) : null}

        {!isLoading && !hasFailure ? (
          <>
            <BranchList branches={branches} onSaved={refresh} />

            <RoomTable
              rooms={rooms}
              branches={branches}
              selectedSlug={selectedSlug}
              onSelect={setSelectedSlug}
            />

            <Dialog
              open={selected !== null}
              onOpenChange={(open) => {
                if (!open) setSelectedSlug(null);
              }}
            >
              <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-4xl">
                {selected ? (
                  <>
                    <DialogHeader>
                      <DialogTitle>Sửa phòng {selected.code}</DialogTitle>
                      <DialogDescription className="sr-only">
                        Sửa thông tin và giá của phòng {selected.code}
                      </DialogDescription>
                    </DialogHeader>
                    <Tabs key={selected.slug} defaultValue="info">
                      <TabsList>
                        <TabsTrigger value="info">Thông tin và giá</TabsTrigger>
                        <TabsTrigger value="images">Ảnh ({selected.imageCount})</TabsTrigger>
                      </TabsList>
                      {/* Giữ form khi chuyển tab để không mất phần đang sửa. */}
                      <TabsContent value="info" forceMount className="data-[state=inactive]:hidden">
                        <RoomForm
                          mode="edit"
                          branches={branches}
                          room={selected}
                          onSaved={() => {
                            refresh();
                            setSelectedSlug(null);
                          }}
                        />
                      </TabsContent>
                      {/* Giữ cả tab Ảnh: không mất ảnh đang chờ và tiến độ tải. */}
                      <TabsContent
                        value="images"
                        forceMount
                        className="data-[state=inactive]:hidden"
                      >
                        <RoomImages slug={selected.slug} />
                      </TabsContent>
                    </Tabs>
                  </>
                ) : null}
              </DialogContent>
            </Dialog>
          </>
        ) : null}
      </section>
    </>
  );
}

function BranchList({ branches, onSaved }: { branches: AdminBranch[]; onSaved: () => void }) {
  if (branches.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Chưa có cơ sở nào. Thêm cơ sở trước khi thêm phòng.
      </p>
    );
  }

  return (
    <section aria-labelledby="branch-heading" className="flex flex-col gap-3">
      <h2 id="branch-heading" className="text-lg font-semibold">
        Cơ sở
      </h2>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {branches.map((branch) => (
          <li key={branch.slug} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex flex-col">
              <span className="font-medium">{branch.name}</span>
              <span className="text-sm text-muted-foreground">{branch.district}</span>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge active={branch.isActive} />
              <ActionDialog
                triggerLabel={`Sửa ${branch.name}`}
                title={`Sửa cơ sở ${branch.name}`}
                compact
              >
                {(close) => (
                  <BranchForm
                    mode="edit"
                    branch={branch}
                    onSaved={() => {
                      onSaved();
                      close();
                    }}
                  />
                )}
              </ActionDialog>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RoomTable({
  rooms,
  branches,
  selectedSlug,
  onSelect,
}: {
  rooms: AdminRoom[];
  branches: AdminBranch[];
  selectedSlug: string | null;
  onSelect: (slug: string) => void;
}) {
  if (rooms.length === 0) {
    return <p className="text-sm text-muted-foreground">Chưa có phòng nào.</p>;
  }

  return (
    <div className="relative overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full text-left text-xs sm:text-sm">
        <caption className="sr-only">Danh sách phòng và giá</caption>
        <thead className="bg-secondary text-primary-deep">
          <tr>
            <th scope="col" className="px-2 py-2 font-semibold whitespace-nowrap sm:px-3">
              Mã
            </th>
            <th scope="col" className="px-2 py-2 font-semibold whitespace-nowrap sm:px-3">
              Tên · cơ sở
            </th>
            <th scope="col" className="px-2 py-2 font-semibold whitespace-nowrap sm:px-3">
              Giá đêm
            </th>
            <th scope="col" className="px-2 py-2 font-semibold whitespace-nowrap sm:px-3">
              Giờ đầu / giờ sau
            </th>
            <th scope="col" className="px-2 py-2 font-semibold whitespace-nowrap sm:px-3">
              Ảnh
            </th>
            <th scope="col" className="px-2 py-2 font-semibold whitespace-nowrap sm:px-3">
              Hiện
            </th>
            <th scope="col" className="px-2 py-2 whitespace-nowrap sm:px-3">
              <span className="sr-only">Thao tác</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rooms.map((room) => {
            const branchName =
              branches.find((branch) => branch.slug === room.branchSlug)?.name ?? room.branchSlug;
            const isSelected = room.slug === selectedSlug;

            return (
              <tr
                key={room.slug}
                className={isSelected ? "bg-secondary/60" : undefined}
                data-selected={isSelected}
              >
                <td className="px-2 py-3 font-mono text-xs whitespace-nowrap sm:px-3">
                  {room.code}
                </td>
                <td className="min-w-40 px-2 py-3 sm:px-3">
                  {room.name} <span className="text-muted-foreground">· {branchName}</span>
                </td>
                <td className="px-2 py-3 whitespace-nowrap sm:px-3">
                  {formatVnd(room.nightPrice)}
                </td>
                <td className="px-2 py-3 whitespace-nowrap sm:px-3">
                  {room.hourFirstPrice === null || room.hourNextPrice === null
                    ? "—"
                    : `${formatVnd(room.hourFirstPrice)} / ${formatVnd(room.hourNextPrice)}`}
                </td>
                <td className="px-2 py-3 whitespace-nowrap sm:px-3">{room.imageCount}</td>
                <td className="px-2 py-3 whitespace-nowrap sm:px-3">
                  <StatusBadge active={room.isActive} />
                </td>
                <td className="px-2 py-3 text-right whitespace-nowrap sm:px-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`Sửa phòng ${room.code}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelect(room.slug)}
                  >
                    Sửa
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={
        active
          ? "rounded-full bg-secondary px-2.5 py-1 text-xs font-medium whitespace-nowrap text-primary-deep"
          : "rounded-full bg-muted px-2.5 py-1 text-xs font-medium whitespace-nowrap text-muted-foreground"
      }
    >
      {active ? "Đang hiện" : "Đang ẩn"}
    </span>
  );
}

/** Nút mở hộp thoại; nội dung nhận hàm đóng để form tự đóng sau khi lưu. */
function ActionDialog({
  triggerLabel,
  title,
  children,
  disabled,
  compact,
  wide,
}: {
  triggerLabel: string;
  title: string;
  children: (close: () => void) => ReactNode;
  disabled?: boolean;
  compact?: boolean;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant={compact ? "outline" : "default"}
          size={compact ? "sm" : "default"}
          disabled={disabled}
          aria-label={triggerLabel}
        >
          {compact ? "Sửa" : triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent
        className={`max-h-[90dvh] overflow-y-auto ${wide ? "sm:max-w-4xl" : "sm:max-w-xl"}`}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">{title}</DialogDescription>
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}
