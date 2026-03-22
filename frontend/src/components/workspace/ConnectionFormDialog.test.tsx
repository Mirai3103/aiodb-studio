import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import type { ConnectionDTO } from "@/components/workspace/connection-form-logic";
import {
  changeInputValue,
  click,
  createDOMEnvironment,
  findButtonByText,
  findInputById,
  renderApp,
  waitFor,
} from "@/test/dom-test-utils";

const serviceState = {
  testRequests: [] as Array<Record<string, unknown>>,
  openRequests: [] as Array<Record<string, unknown>>,
};

mock.module("@wailsio/runtime", () => ({
  Call: {
    ByID: (id: number, request?: Record<string, unknown>) => {
      switch (id) {
        case 99910012:
          return Promise.resolve({
            connectionId: "conn-saved",
            name: "Saved",
            driver: "postgres",
            host: "localhost",
            port: 5432,
            databaseName: "postgres",
            username: "dev",
            sslMode: "",
            createdAt: "2026-03-22T00:00:00Z",
            updatedAt: "2026-03-22T00:00:00Z",
            hasSecret: false,
          });
        case 854926829:
          serviceState.testRequests.push(request ?? {});
          return Promise.resolve({ message: "Connection test succeeded." });
        case 51886105:
          serviceState.openRequests.push(request ?? {});
          return Promise.resolve({ connectionId: "conn-1", name: "Primary DB" });
        default:
          throw new Error(`Unexpected Wails call id: ${id}`);
      }
    },
  },
  CancellablePromise: Promise,
  Create: {
    Array: <T,>(factory: (value: unknown) => T) => (values: unknown[]) => values.map(factory),
  },
}));

const { ConnectionFormDialog } = await import("./ConnectionFormDialog");

describe("ConnectionFormDialog", () => {
  let env: ReturnType<typeof createDOMEnvironment> | null = null;
  let rendered: Awaited<ReturnType<typeof renderApp>> | null = null;

  beforeEach(() => {
    serviceState.testRequests = [];
    serviceState.openRequests = [];
    env = createDOMEnvironment();
  });

  afterEach(async () => {
    if (rendered) {
      await rendered.unmount();
      rendered = null;
    }
    env?.cleanup();
    env = null;
  });

  it("requires a successful test before opening from connect intent", async () => {
    const connected: Array<{ connectionId: string; name: string }> = [];
    const initialConnection: ConnectionDTO = {
      connectionId: "conn-1",
      name: "Primary DB",
      driver: "postgres",
      host: "localhost",
      port: 5432,
      databaseName: "postgres",
      username: "dev",
      sslMode: "disable",
      hasSecret: false,
    };

    rendered = await renderApp(
      <ConnectionFormDialog
        open
        mode="edit"
        intent="connect"
        initialConnection={initialConnection}
        onOpenChange={() => {}}
        onSaved={() => {}}
        onConnected={(result) => connected.push(result)}
      />,
    );

    const openButton = findButtonByText("Open Connection");
    expect(openButton.disabled).toBe(true);

    await changeInputValue(findInputById("connection-password"), "runtime-password");
    await click(findButtonByText("Test Connection"));

    await waitFor(() => document.body.textContent?.includes("Connection test succeeded.") === true);
    expect(findButtonByText("Open Connection").disabled).toBe(false);

    await click(findButtonByText("Open Connection"));

    await waitFor(() => connected.length === 1);
    expect(serviceState.testRequests).toHaveLength(1);
    expect(serviceState.openRequests).toHaveLength(1);
    expect(serviceState.openRequests[0]?.connectionId).toBe("conn-1");
    expect(connected[0]).toEqual({ connectionId: "conn-1", name: "Primary DB" });
  });
});
