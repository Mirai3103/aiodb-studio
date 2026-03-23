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
  browseRequests: [] as string[],
  listConnections: [] as Array<Record<string, unknown>>,
  openRequests: [] as Array<Record<string, unknown>>,
  testRequests: [] as Array<Record<string, unknown>>,
  deleteRequests: [] as string[],
  toggleFavoriteRequests: [] as Array<Record<string, unknown>>,
};

mock.module("@wailsio/runtime", () => ({
  Call: {
    ByID: () => {
      throw new Error("Use mocked service functions instead of low-level Call.ByID");
    },
  },
  CancellablePromise: Promise,
  Create: {
    Array: <T,>(factory: (value: unknown) => T) => (values: unknown[]) => values.map(factory),
  },
}));

mock.module("../../bindings/github.com/Mirai3103/aiodb-studio/connectionservice.ts", () => ({
  BrowseSQLiteFile: (currentPath: string) => {
    serviceState.browseRequests.push(currentPath);
    return Promise.resolve({ path: "/tmp/selected.db", cancelled: false });
  },
  ListConnections: () => Promise.resolve(serviceState.listConnections),
  OpenConnection: (request: Record<string, unknown>) => {
    serviceState.openRequests.push(request);
    return Promise.resolve({
      connectionId: String(request.connectionId ?? ""),
      name: String(request.name ?? "Primary DB"),
    });
  },
  TestConnection: (request: Record<string, unknown>) => {
    serviceState.testRequests.push(request);
    return Promise.resolve({ message: "Connection test succeeded." });
  },
  SaveConnection: (request: Record<string, unknown>) => {
    return Promise.resolve({
      connectionId: String(request.connectionId ?? "new-conn"),
      ...request,
    });
  },
  DeleteConnection: (id: string) => {
    serviceState.deleteRequests.push(id);
    return Promise.resolve(undefined);
  },
  ToggleFavorite: (request: Record<string, unknown>) => {
    serviceState.toggleFavoriteRequests.push(request);
    const connectionId = String(request.connectionId ?? "");
    const favorite = Boolean(request.favorite);
    serviceState.listConnections = serviceState.listConnections.map((connection) =>
      connection.connectionId === connectionId ? { ...connection, favorite } : connection,
    );
    return Promise.resolve(
      serviceState.listConnections.find((connection) => connection.connectionId === connectionId),
    );
  },
}));

const { WorkspaceRoute } = await import("./index");

describe("WorkspaceRoute", () => {
  let env: ReturnType<typeof createDOMEnvironment> | null = null;
  let rendered: Awaited<ReturnType<typeof renderApp>> | null = null;

  beforeEach(() => {
    serviceState.browseRequests = [];
    serviceState.listConnections = [];
    serviceState.openRequests = [];
    serviceState.testRequests = [];
    serviceState.deleteRequests = [];
    serviceState.toggleFavoriteRequests = [];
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

  it("renders quick-access favorites and recent connections from saved metadata", async () => {
    serviceState.listConnections = [
      {
        connectionId: "conn-1",
        name: "Favorite DB",
        driver: "postgres",
        host: "localhost",
        port: 5432,
        databaseName: "postgres",
        username: "dev",
        sslMode: "disable",
        hasSecret: true,
        favorite: true,
        lastUsedAt: "2026-03-23T09:00:00Z",
      },
      {
        connectionId: "conn-2",
        name: "Recent DB",
        driver: "postgres",
        host: "localhost",
        port: 5432,
        databaseName: "analytics",
        username: "dev",
        sslMode: "disable",
        hasSecret: true,
        favorite: false,
        lastUsedAt: "2026-03-23T08:00:00Z",
      },
      {
        connectionId: "conn-3",
        name: "Dormant DB",
        driver: "postgres",
        host: "localhost",
        port: 5432,
        databaseName: "archive",
        username: "dev",
        sslMode: "disable",
        hasSecret: true,
        favorite: false,
      },
    ];

    rendered = await renderApp(<WorkspaceRoute />);

    await waitFor(() => document.body.textContent?.includes("Favorite DB") === true);
    expect(document.body.textContent).toContain("Favorites");
    expect(document.body.textContent).toContain("Recent Connections");
    expect(document.body.textContent).toContain("Favorite");
  });

  it("toggles favorite state without leaving the workspace", async () => {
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
        favorite: false,
      },
    ];

    rendered = await renderApp(<WorkspaceRoute />);

    await waitFor(() => document.body.textContent?.includes("Primary DB") === true);
    await click(findButtonByText("Favorite"));

    await waitFor(() => document.body.textContent?.includes("Unfavorite") === true);
    expect(document.body.textContent).toContain("Favorites");
    expect(serviceState.toggleFavoriteRequests).toEqual([
      { connectionId: "conn-1", favorite: true },
    ]);
  });

  it("reopens a recent connection from the quick-access surface", async () => {
    serviceState.listConnections = [
      {
        connectionId: "conn-1",
        name: "Recent DB",
        driver: "postgres",
        host: "localhost",
        port: 5432,
        databaseName: "postgres",
        username: "dev",
        sslMode: "disable",
        hasSecret: true,
        favorite: false,
        lastUsedAt: "2026-03-23T09:00:00Z",
      },
      {
        connectionId: "conn-2",
        name: "Dormant DB",
        driver: "postgres",
        host: "localhost",
        port: 5432,
        databaseName: "archive",
        username: "dev",
        sslMode: "disable",
        hasSecret: true,
        favorite: false,
      },
    ];

    rendered = await renderApp(<WorkspaceRoute />);

    await waitFor(() => document.body.textContent?.includes("Recent Connections") === true);
    await click(findButtonByText("Open"));

    await waitFor(() => document.body.textContent?.includes("Active: Recent DB") === true);
    expect(serviceState.openRequests).toHaveLength(1);
    expect(serviceState.openRequests[0]?.connectionId).toBe("conn-1");
  });
});
