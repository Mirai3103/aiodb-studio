import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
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
  listConnections: [] as Array<Record<string, unknown>>,
  openRequests: [] as Array<Record<string, unknown>>,
  testRequests: [] as Array<Record<string, unknown>>,
  deleteRequests: [] as string[],
};

mock.module("@wailsio/runtime", () => ({
  Call: {
    ByID: (id: number, request?: Record<string, unknown> | string) => {
      switch (id) {
        case 645322174:
          return Promise.resolve(serviceState.listConnections);
        case 51886105:
          serviceState.openRequests.push((request as Record<string, unknown>) ?? {});
          return Promise.resolve({
            connectionId: String((request as Record<string, unknown> | undefined)?.connectionId ?? ""),
            name: String((request as Record<string, unknown> | undefined)?.name ?? "Primary DB"),
          });
        case 854926829:
          serviceState.testRequests.push((request as Record<string, unknown>) ?? {});
          return Promise.resolve({ message: "Connection test succeeded." });
        case 301347162:
          serviceState.deleteRequests.push(String(request ?? ""));
          return Promise.resolve(undefined);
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

const { WorkspaceRoute } = await import("./index");

describe("WorkspaceRoute", () => {
  let env: ReturnType<typeof createDOMEnvironment> | null = null;
  let rendered: Awaited<ReturnType<typeof renderApp>> | null = null;

  beforeEach(() => {
    serviceState.listConnections = [];
    serviceState.openRequests = [];
    serviceState.testRequests = [];
    serviceState.deleteRequests = [];
    env = createDOMEnvironment();
    Object.defineProperty(window, "confirm", {
      configurable: true,
      value: () => true,
    });
  });

  afterEach(async () => {
    if (rendered) {
      await rendered.unmount();
      rendered = null;
    }
    env?.cleanup();
    env = null;
  });

  it("routes no-secret open through the dialog and then activates the connection", async () => {
    serviceState.listConnections = [
      {
        connectionId: "conn-1",
        name: "Primary DB",
        driver: "postgres",
        host: "localhost",
        port: 5432,
        databaseName: "postgres",
        username: "dev",
        sslMode: "disable",
        hasSecret: false,
      },
    ];

    rendered = await renderApp(<WorkspaceRoute />);

    await waitFor(() => document.body.textContent?.includes("Primary DB") === true);
    await click(findButtonByText("Open"));

    await waitFor(() => document.body.textContent?.includes("Open Connection") === true);
    expect(serviceState.openRequests).toHaveLength(0);

    await changeInputValue(findInputById("connection-password"), "runtime-password");
    await click(findButtonByText("Test Connection"));
    await waitFor(() => document.body.textContent?.includes("Connection test succeeded.") === true);

    await click(findButtonByText("Open Connection"));
    await waitFor(() => document.body.textContent?.includes("Active: Primary DB") === true);

    expect(serviceState.testRequests).toHaveLength(1);
    expect(serviceState.openRequests).toHaveLength(1);
    expect(serviceState.openRequests[0]?.connectionId).toBe("conn-1");
  });

  it("clears active state when the active connection is deleted", async () => {
    serviceState.listConnections = [
      {
        connectionId: "conn-1",
        name: "Primary DB",
        driver: "postgres",
        host: "localhost",
        port: 5432,
        databaseName: "postgres",
        username: "dev",
        sslMode: "disable",
        hasSecret: true,
      },
    ];

    rendered = await renderApp(<WorkspaceRoute />);

    await waitFor(() => document.body.textContent?.includes("Primary DB") === true);
    await click(findButtonByText("Open"));
    await waitFor(() => document.body.textContent?.includes("Active: Primary DB") === true);

    await click(findButtonByText("Delete"));
    await waitFor(() => document.body.textContent?.includes("0 Connections Active") === true);

    expect(serviceState.deleteRequests).toEqual(["conn-1"]);
  });
});
