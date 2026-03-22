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

  if (form.driver === "sqlite" && !form.databaseName.trim()) {
    errors.databaseName = "SQLite file path is required.";
  }

  if (form.rememberSecret && form.password.trim() === "" && form.driver !== "sqlite") {
    errors.password = "Password is required when remembering credentials.";
  }

  return errors;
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
  return [next, ...current.filter((item) => item.connectionId !== next.connectionId)];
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
