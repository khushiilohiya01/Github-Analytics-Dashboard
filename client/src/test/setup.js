import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, vi } from "vitest";
import { takeUnexpectedRequests } from "./fakeServer.js";

// jsdom does not implement scrolling, which the router's ScrollRestoration uses
window.scrollTo = () => {};

// A test that forgets to set up fakeServer() still never reaches the network
beforeEach(() => {
  vi.stubGlobal("fetch", async (url) => {
    throw new Error(`No fake server for ${url}`);
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  expect(takeUnexpectedRequests(), "requests with no fake answer").toEqual([]);
});
