export type ConnectionDriver = "postgres" | "mysql" | "sqlite";

export type FormState = {
  name: string;
  driver: ConnectionDriver;
  host: string;
  port: string;
  databaseName: string;
  username: string;
  sslMode: string;
  password: string;
  rememberSecret: boolean;
};

export type FormErrors = Partial<Record<keyof FormState, string>> & { form?: string };

export type ConnectionDTO = {
  connectionId: string;
  name: string;
  driver: string;
  host: string;
  port?: number;
  databaseName: string;
  username?: string;
  sslMode?: string;
  favorite?: boolean;
  lastUsedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  hasSecret?: boolean;
};

export type TestConnectionResultDTO = {
  connectionId?: string;
  driver: string;
  success: boolean;
  status: string;
  message: string;
  testedAt: string;
};

export type OpenConnectionResultDTO = {
  connectionId: string;
  name: string;
  driver: string;
  active: boolean;
  message: string;
  openedAt: string;
};

export type SQLiteBrowseResult = {
  path: string;
  cancelled: boolean;
};

export const initialForm: FormState = {
  name: "",
  driver: "postgres",
  host: "",
  port: "5432",
  databaseName: "",
  username: "",
  sslMode: "",
  password: "",
  rememberSecret: true,
};

export const DEFAULT_POSTGRES_PORT = "5432";
export const DEFAULT_MYSQL_PORT = "3306";

export function defaultPort(driver: ConnectionDriver): string {
  if (driver === "postgres") return DEFAULT_POSTGRES_PORT;
  if (driver === "mysql") return DEFAULT_MYSQL_PORT;
  return "";
}

export function validateForm(form: FormState): FormErrors {
  const errors: FormErrors = {};

  if (!form.name.trim()) {
    errors.name = "Connection name is required.";
  }
  if (!form.driver) {
    errors.driver = "Connection type is required.";
  }

  if (form.driver === "postgres" || form.driver === "mysql") {
    if (!form.host.trim()) {
      errors.host = "Host is required.";
    }
    const parsedPort = Number.parseInt(form.port, 10);
    if (!Number.isInteger(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
      errors.port = "Port must be between 1 and 65535.";
    }
    if (!form.databaseName.trim()) {
      errors.databaseName = "Database name is required.";
    }
    if (!form.username.trim()) {
      errors.username = "Username is required.";
    }
  }

  if (form.driver === "sqlite") {
    const cleanPath = form.databaseName.trim();
    if (!cleanPath) {
      errors.databaseName = "SQLite file path is required.";
    } else if (cleanPath === "." || cleanPath === "/" || cleanPath === "\\") {
      errors.databaseName = "Invalid SQLite database path.";
    }
  }

  if (form.rememberSecret && form.password.trim() === "" && form.driver !== "sqlite") {
    errors.password = "Password is required when remembering credentials.";
  }

  return errors;
}

export function selectedSQLitePath(result: SQLiteBrowseResult): string | null {
  const nextPath = result.path.trim();
  if (result.cancelled || nextPath === "") {
    return null;
  }
  return nextPath;
}

export function mapBackendError(message: string): FormErrors {
  const lower = message.toLowerCase();
  // Match based on specific backend error substrings from service.go
  if (lower.includes("name is required")) return { name: "Name is required." };
  if (lower.includes("driver is required") || lower.includes("unsupported driver"))
    return { driver: "Database type is invalid." };
  if (lower.includes("host is required")) return { host: "Host is required." };
  if (lower.includes("port must be between")) return { port: "Invalid port number." };
  if (lower.includes("port must be greater")) return { port: "Invalid port number." };
  if (lower.includes("databasename is required")) return { databaseName: "Database path/name is required." };
  if (lower.includes("username is required")) return { username: "Username is required." };
  if (lower.includes("password is required")) return { password: "Password is required." };
  
  return { form: message };
}

export function firstFieldError(errors: FormErrors): keyof FormState | null {
  const order: (keyof FormState)[] = [
    "name",
    "driver",
    "host",
    "port",
    "databaseName",
    "username",
    "password",
    "sslMode",
    "rememberSecret",
  ];
  for (const key of order) {
    if (errors[key]) return key;
  }
  return null;
}

export function fieldID(key: keyof FormState): string {
  if (key === "name") return "connection-name";
  if (key === "driver") return "connection-driver";
  if (key === "host") return "connection-host";
  if (key === "port") return "connection-port";
  if (key === "databaseName") return "connection-database";
  if (key === "username") return "connection-username";
  if (key === "password") return "connection-password";
  if (key === "sslMode") return "connection-ssl-mode";
  return "connection-remember-secret";
}

export function upsertConnectionList(
  current: ConnectionDTO[],
  next: ConnectionDTO
): ConnectionDTO[] {
  const updated = [next, ...current.filter((item) => item.connectionId !== next.connectionId)];
  return sortConnectionsForWorkspace(updated);
}

export function removeConnectionFromList(current: ConnectionDTO[], connectionId: string): ConnectionDTO[] {
  return current.filter((item) => item.connectionId !== connectionId);
}

export function findConnectionByID(current: ConnectionDTO[], connectionID: string): ConnectionDTO | null {
  return current.find((item) => item.connectionId === connectionID) ?? null;
}

export function canOpenConnectionDirectly(connection: Pick<ConnectionDTO, "driver" | "hasSecret">): boolean {
  return connection.driver === "sqlite" || Boolean(connection.hasSecret);
}

export function sortConnectionsForWorkspace(current: ConnectionDTO[]): ConnectionDTO[] {
  return [...current].sort(compareConnectionsForWorkspace);
}

export function favoriteConnections(current: ConnectionDTO[]): ConnectionDTO[] {
  return sortConnectionsForWorkspace(current).filter((item) => Boolean(item.favorite));
}

export function recentConnections(current: ConnectionDTO[], limit = 5): ConnectionDTO[] {
  return [...current]
    .filter((item) => Boolean(item.lastUsedAt))
    .sort((left, right) => compareRecentActivity(left.lastUsedAt, right.lastUsedAt))
    .slice(0, limit);
}

export function buildEditFormState(connection: ConnectionDTO): FormState {
  const driver = normalizeDriver(connection.driver);
  return {
    name: connection.name ?? "",
    driver,
    host: driver === "sqlite" ? "" : (connection.host ?? ""),
    port: driver === "sqlite" ? "" : String(connection.port && connection.port > 0 ? connection.port : defaultPort(driver)),
    databaseName: connection.databaseName ?? "",
    username: driver === "sqlite" ? "" : (connection.username ?? ""),
    sslMode: connection.sslMode ?? "",
    password: "",
    // We cannot infer secure-store state from DTO; user opts in only when setting a new password.
    rememberSecret: false,
  };
}

function normalizeDriver(driver: string): ConnectionDriver {
  const value = driver.toLowerCase();
  if (value === "postgres" || value === "postgresql") return "postgres";
  if (value === "mysql" || value === "sqlite") return value;
  return "postgres";
}

function compareConnectionsForWorkspace(left: ConnectionDTO, right: ConnectionDTO): number {
  const leftFavorite = !!left.favorite;
  const rightFavorite = !!right.favorite;
  if (leftFavorite !== rightFavorite) {
    return leftFavorite ? -1 : 1;
  }

  const recentComparison = compareRecentActivity(left.lastUsedAt, right.lastUsedAt);
  if (recentComparison !== 0) {
    return recentComparison;
  }

  const leftUpdated = parseTimestamp(left.updatedAt);
  const rightUpdated = parseTimestamp(right.updatedAt);
  if (leftUpdated !== rightUpdated) {
    return rightUpdated - leftUpdated;
  }

  const leftCreated = parseTimestamp(left.createdAt);
  const rightCreated = parseTimestamp(right.createdAt);
  if (leftCreated !== rightCreated) {
    return rightCreated - leftCreated;
  }

  const leftName = (left.name || "").toLowerCase();
  const rightName = (right.name || "").toLowerCase();
  if (leftName < rightName) return -1;
  if (leftName > rightName) return 1;

  return left.connectionId.localeCompare(right.connectionId);
}

function compareRecentActivity(left?: string, right?: string): number {
  const leftTime = parseTimestamp(left);
  const rightTime = parseTimestamp(right);

  const leftHasValue = leftTime > 0;
  const rightHasValue = rightTime > 0;
  if (leftHasValue !== rightHasValue) {
    return leftHasValue ? -1 : 1;
  }
  if (leftTime !== rightTime) {
    return rightTime - leftTime;
  }
  return 0;
}

function parseTimestamp(value?: string): number {
  if (!value) return 0;
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    // Fallback for some potentially malformed RFC3339 if necessary,
    // but Date.parse is generally good for standard ISO/RFC3339.
    return 0;
  }
  return parsed;
}
