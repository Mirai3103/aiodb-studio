import { describe, expect, it } from "bun:test";
import {
  selectedSQLitePath,
  buildEditFormState,
  canOpenConnectionDirectly,
  defaultPort,
  favoriteConnections,
  findConnectionByID,
  initialForm,
  mapBackendError,
  recentConnections,
  removeConnectionFromList,
  sortConnectionsForWorkspace,
  upsertConnectionList,
  validateForm,
} from "./connection-form-logic";

describe("connection-form-logic", () => {
  it("validates postgres required fields", () => {
    const errors = validateForm({
      ...initialForm,
      driver: "postgres",
      name: "",
      host: "",
      port: "0",
      databaseName: "",
      username: "",
      password: "",
      rememberSecret: true,
    });

    expect(errors.name).toBeDefined();
    expect(errors.host).toBeDefined();
    expect(errors.port).toBeDefined();
    expect(errors.databaseName).toBeDefined();
    expect(errors.username).toBeDefined();
    expect(errors.password).toBeDefined();
  });

  it("validates sqlite required fields without host and username", () => {
    const invalid = validateForm({
      ...initialForm,
      driver: "sqlite",
      name: "Local SQLite",
      databaseName: "",
      rememberSecret: false,
    });
    expect(invalid.databaseName).toBeDefined();
    expect(invalid.host).toBeUndefined();
    expect(invalid.username).toBeUndefined();

    const valid = validateForm({
      ...initialForm,
      driver: "sqlite",
      name: "Local SQLite",
      databaseName: "/tmp/local.db",
      rememberSecret: false,
    });
    expect(Object.keys(valid)).toHaveLength(0);
  });

  it("rejects invalid SQLite directory placeholders", () => {
    const form = { ...initialForm, driver: "sqlite" as const, databaseName: "." };
    const errors = validateForm(form);
    expect(errors.databaseName).toBe("Invalid SQLite database path.");

    const formSlash = { ...form, databaseName: "/" };
    expect(validateForm(formSlash).databaseName).toBe("Invalid SQLite database path.");
  });

  it("returns a browsed SQLite path only for a real file selection", () => {
    expect(selectedSQLitePath({ path: "/tmp/local.db", cancelled: false })).toBe("/tmp/local.db");
    expect(selectedSQLitePath({ path: "   ", cancelled: false })).toBeNull();
    expect(selectedSQLitePath({ path: "/tmp/local.db", cancelled: true })).toBeNull();
  });

  it("maps backend errors to inline fields", () => {
    expect(mapBackendError("invalid connection: host is required").host).toBe("Host is required.");
    expect(mapBackendError("invalid connection: unsupported driver").driver).toBe("Database type is invalid.");
    expect(mapBackendError("something unexpected").form).toBe("something unexpected");
  });

  it("updates existing connection in list without duplicates", () => {
    const initial = [
      {
        connectionId: "conn-1",
        name: "Old Name",
        driver: "postgres",
        host: "localhost",
        databaseName: "postgres",
      },
    ];
    const updated = {
      connectionId: "conn-1",
      name: "New Name",
      driver: "postgres",
      host: "localhost",
      databaseName: "postgres",
    };
    const next = upsertConnectionList(initial, updated);

    expect(next).toHaveLength(1);
    expect(next[0]?.name).toBe("New Name");
  });

  it("adds a new connection to the top of the list", () => {
    const initial = [
      {
        connectionId: "conn-1",
        name: "Conn 1",
        driver: "postgres",
        host: "localhost",
        databaseName: "db1",
      },
    ];
    const newItem = {
      connectionId: "conn-2",
      name: "Conn 2",
      driver: "mysql",
      host: "127.0.0.1",
      databaseName: "db2",
      updatedAt: "2026-03-23T11:00:00Z",
    };
    const next = upsertConnectionList(initial, newItem);

    expect(next).toHaveLength(2);
    expect(next[0]?.connectionId).toBe("conn-2");
    expect(next[1]?.connectionId).toBe("conn-1");
  });

  it("handles upserting into an empty list", () => {
    const newItem = {
      connectionId: "conn-1",
      name: "First Conn",
      driver: "sqlite",
      host: "",
      databaseName: "local.db",
    };
    const next = upsertConnectionList([], newItem);
    expect(next).toHaveLength(1);
    expect(next[0]?.connectionId).toBe("conn-1");
  });

  it("removes only the targeted connection from the list", () => {
    const initial = [
      { connectionId: "conn-1", name: "One", driver: "postgres", host: "localhost", databaseName: "db1" },
      { connectionId: "conn-2", name: "Two", driver: "mysql", host: "127.0.0.1", databaseName: "db2" },
      { connectionId: "conn-3", name: "Three", driver: "sqlite", host: "", databaseName: "/tmp/db3.sqlite" },
    ];

    const next = removeConnectionFromList(initial, "conn-2");
    expect(next).toHaveLength(2);
    expect(next.map((item) => item.connectionId)).toEqual(["conn-1", "conn-3"]);
  });

  it("keeps list unchanged when deleting unknown connection id", () => {
    const initial = [
      { connectionId: "conn-1", name: "One", driver: "postgres", host: "localhost", databaseName: "db1" },
    ];
    const next = removeConnectionFromList(initial, "conn-missing");
    expect(next).toEqual(initial);
  });

  it("finds the active connection by id", () => {
    const connections = [
      { connectionId: "conn-1", name: "One", driver: "postgres", host: "localhost", databaseName: "db1" },
      { connectionId: "conn-2", name: "Two", driver: "mysql", host: "127.0.0.1", databaseName: "db2" },
    ];

    expect(findConnectionByID(connections, "conn-2")?.name).toBe("Two");
    expect(findConnectionByID(connections, "missing")).toBeNull();
  });

  it("opens sqlite or saved-secret connections directly", () => {
    expect(canOpenConnectionDirectly({ driver: "sqlite", hasSecret: false })).toBe(true);
    expect(canOpenConnectionDirectly({ driver: "postgres", hasSecret: true })).toBe(true);
    expect(canOpenConnectionDirectly({ driver: "mysql", hasSecret: false })).toBe(false);
  });

  it("sorts favorites ahead of other connections and orders recents deterministically", () => {
    const sorted = sortConnectionsForWorkspace([
      {
        connectionId: "conn-3",
        name: "Never Used",
        driver: "postgres",
        host: "localhost",
        databaseName: "archive",
        updatedAt: "2026-03-23T07:00:00Z",
      },
      {
        connectionId: "conn-2",
        name: "Recent Standard",
        driver: "postgres",
        host: "localhost",
        databaseName: "analytics",
        lastUsedAt: "2026-03-23T09:00:00Z",
        updatedAt: "2026-03-23T09:00:00Z",
      },
      {
        connectionId: "conn-1",
        name: "Favorite DB",
        driver: "postgres",
        host: "localhost",
        databaseName: "postgres",
        favorite: true,
        updatedAt: "2026-03-23T08:00:00Z",
      },
    ]);

    expect(sorted.map((item) => item.connectionId)).toEqual(["conn-1", "conn-2", "conn-3"]);
  });

  it("derives favorite and recent quick-access lists from saved metadata", () => {
    const connections = [
      {
        connectionId: "conn-1",
        name: "Favorite DB",
        driver: "postgres",
        host: "localhost",
        databaseName: "postgres",
        favorite: true,
        lastUsedAt: "2026-03-23T09:00:00Z",
      },
      {
        connectionId: "conn-2",
        name: "Recent DB",
        driver: "postgres",
        host: "localhost",
        databaseName: "analytics",
        lastUsedAt: "2026-03-23T08:00:00Z",
      },
      {
        connectionId: "conn-3",
        name: "Dormant DB",
        driver: "postgres",
        host: "localhost",
        databaseName: "archive",
      },
    ];

    expect(favoriteConnections(connections).map((item) => item.connectionId)).toEqual(["conn-1"]);
    expect(recentConnections(connections).map((item) => item.connectionId)).toEqual(["conn-1", "conn-2"]);
  });

  it("provides engine default ports", () => {
    expect(defaultPort("postgres")).toBe("5432");
    expect(defaultPort("mysql")).toBe("3306");
    expect(defaultPort("sqlite")).toBe("");
  });

  it("builds edit-mode form state from a saved connection without exposing a password", () => {
    const form = buildEditFormState({
      connectionId: "conn-1",
      name: "Primary DB",
      driver: "postgres",
      host: "db.internal",
      port: 5432,
      databaseName: "appdb",
      username: "app_user",
      sslMode: "require",
    });

    expect(form.name).toBe("Primary DB");
    expect(form.driver).toBe("postgres");
    expect(form.host).toBe("db.internal");
    expect(form.port).toBe("5432");
    expect(form.databaseName).toBe("appdb");
    expect(form.username).toBe("app_user");
    expect(form.sslMode).toBe("require");
    expect(form.password).toBe("");
    expect(form.rememberSecret).toBe(false);
  });
});
