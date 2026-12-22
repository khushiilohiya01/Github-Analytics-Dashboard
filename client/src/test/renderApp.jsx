import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { vi } from "vitest";

// Renders the whole app at "path", as main.jsx does. App.jsx creates its router when it is
// loaded, so it is loaded again for every test to start at the right address.
export async function renderApp(path = "/") {
  window.history.replaceState(null, "", path);
  vi.resetModules();
  const { default: App } = await import("../App.jsx");
  const user = userEvent.setup();
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  return user;
}
