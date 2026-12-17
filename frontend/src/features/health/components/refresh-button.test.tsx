import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { RefreshButton } from "./refresh-button";

const refresh = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

it("tải lại trạng thái khi bấm nút", async () => {
  render(<RefreshButton />);

  await userEvent.click(screen.getByRole("button", { name: "Kiểm tra lại" }));

  expect(refresh).toHaveBeenCalledOnce();
});
