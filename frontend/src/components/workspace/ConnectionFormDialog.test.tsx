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
  browseRequests: [] as string[],
  browseResponse: { path: "/tmp/selected.db", cancelled: false },
  testRequests: [] as Array<Record<string, unknown>>,
  openRequests: [] as Array<Record<string, unknown>>,
};

mock.module("../../../bindings/github.com/Mirai3103/aiodb-studio/connectionservice.ts", () => ({
  BrowseSQLiteFile: (currentPath: string) => {
    serviceState.browseRequests.push(currentPath);
    return Promise.resolve(serviceState.browseResponse);
  },
  DeleteConnection: () => Promise.resolve(undefined),
  GetConnection: () =>
    Promise.resolve({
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
    }),
  ListConnections: () => Promise.resolve([]),
  SaveConnection: (request: Record<string, unknown>) =>
    Promise.resolve({
      connectionId: "conn-saved",
      name: String(request.name ?? "Saved"),
      driver: String(request.driver ?? "postgres"),
      host: String(request.host ?? "localhost"),
      port: Number(request.port ?? 5432),
      databaseName: String(request.databaseName ?? "postgres"),
      username: String(request.username ?? "dev"),
      sslMode: String(request.sslMode ?? ""),
      createdAt: "2026-03-22T00:00:00Z",
      updatedAt: "2026-03-22T00:00:00Z",
      hasSecret: false,
    }),
  TestConnection: (request: Record<string, unknown>) => {
    serviceState.testRequests.push(request);
    return Promise.resolve({ message: "Connection test succeeded." });
  },
  OpenConnection: (request: Record<string, unknown>) => {
    serviceState.openRequests.push(request);
    return Promise.resolve({ connectionId: "conn-1", name: "Primary DB" });
  },
  ToggleFavorite: () =>
    Promise.resolve({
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
    }),
}));

const { ConnectionFormDialog } = await import("./ConnectionFormDialog");

describe("ConnectionFormDialog", () => {
  let env: ReturnType<typeof createDOMEnvironment> | null = null;
  let rendered: Awaited<ReturnType<typeof renderApp>> | null = null;

  beforeEach(() => {
    serviceState.browseRequests = [];
    serviceState.browseResponse = { path: "/tmp/selected.db", cancelled: false };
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
