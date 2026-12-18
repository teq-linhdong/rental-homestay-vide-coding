import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";

import { installBrowserApis, setDesktopViewport } from "./browser-apis";
import { mockServer } from "./mock-server";

beforeAll(() => {
  installBrowserApis();
  mockServer.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  cleanup();
  setDesktopViewport(false);
  mockServer.resetHandlers();
});

afterAll(() => mockServer.close());
