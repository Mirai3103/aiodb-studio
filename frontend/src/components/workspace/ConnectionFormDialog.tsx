import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  BrowseSQLiteFile,
  OpenConnection,
  SaveConnection,
  TestConnection,
} from "../../../bindings/github.com/Mirai3103/aiodb-studio/connectionservice.ts";
import {
  OpenConnectionRequest,
  SaveConnectionRequest,
  TestConnectionRequest,
} from "../../../bindings/github.com/Mirai3103/aiodb-studio/internal/connections/models.ts";
import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  buildEditFormState,
  defaultPort,
  fieldID,
  firstFieldError,
  initialForm,
  mapBackendError,
  selectedSQLitePath,
  type ConnectionDTO,
  type ConnectionDriver,
  type FormErrors,
  type FormState,
  validateForm,
} from "@/components/workspace/connection-form-logic";

type ConnectionFormDialogProps = {
  open: boolean;
  mode?: "create" | "edit";
  intent?: "manage" | "connect";
  initialConnection?: ConnectionDTO | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (connection: ConnectionDTO) => void;
  onConnected?: (result: { connectionId: string; name: string }) => void;
};


export function ConnectionFormDialog({
  open,
  mode = "create",
  intent = "manage",
  initialConnection = null,
  onOpenChange,
  onSaved,
  onConnected,
}: ConnectionFormDialogProps) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isBrowsingSQLite, setIsBrowsingSQLite] = useState(false);
  const [testMessage, setTestMessage] = useState<string | null>(null);
  const [testTone, setTestTone] = useState<"idle" | "success" | "failed">("idle");
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setErrors({});
      setTestMessage(null);
      setTestTone("idle");
      if (mode === "edit" && initialConnection) {
        setForm(buildEditFormState(initialConnection));
      } else {
        setForm(initialForm);
      }
      setTimeout(() => {
        const input = document.getElementById("connection-name");
        if (input instanceof HTMLElement) {
          input.focus();
        }
      }, 0);
      return;
    }
    setForm(initialForm);
  }, [open, initialConnection, mode]);

  useEffect(() => {
    if (!open || !dialogRef.current) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!isSaving && !isConnecting && !isTesting && !isBrowsingSQLite) {
          onOpenChange(false);
        }
        return;
      }

      if (event.key !== "Tab") return;

      const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex='-1'])"
      );
      if (!focusables || focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
    setTestMessage(null);
    setTestTone("idle");
  };

  const runValidation = (): FormErrors => {
    const nextErrors = validateForm(form);
    setErrors(nextErrors);
    return nextErrors;
  };

  const onBrowseSQLite = async () => {
    setIsBrowsingSQLite(true);
    try {
      const result = await BrowseSQLiteFile(form.databaseName);
      const nextPath = selectedSQLitePath(result);
      if (nextPath) {
        setField("databaseName", nextPath);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to browse for a SQLite database file.";
      setErrors((prev) => ({ ...prev, form: message }));
    } finally {
      setIsBrowsingSQLite(false);
    }
  };

  const focusFirstError = (nextErrors: FormErrors) => {
    const firstError = firstFieldError(nextErrors);
    if (!firstError) return;
    const id = fieldID(firstError);
    if (!id) return;
    const element = document.getElementById(id);
    if (element instanceof HTMLElement) {
      element.focus();
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = runValidation();
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }

    const portValue = Number.parseInt(form.port, 10);
    setIsSaving(true);
    try {
      const request: SaveConnectionRequest = {
        connectionId: mode === "edit" && initialConnection ? initialConnection.connectionId : "",
        name: form.name.trim(),
        driver: form.driver,
        host: form.driver === "sqlite" ? "" : form.host.trim(),
        port: form.driver === "sqlite" ? 0 : (Number.isNaN(portValue) ? 0 : portValue),
        databaseName: form.databaseName.trim(),
        username: form.driver === "sqlite" ? "" : form.username.trim(),
        sslMode: form.sslMode.trim(),
        password: form.password,
        rememberSecret: form.rememberSecret && form.driver !== "sqlite",
      };
      const saved = (await SaveConnection(request)) as ConnectionDTO;
      onSaved(saved);
      onOpenChange(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to save connection.";
      const mapped = mapBackendError(message);
      setErrors(mapped);
      focusFirstError(mapped);
    } finally {
      setIsSaving(false);
    }
  };

  const onTestConnection = async () => {
    const nextErrors = runValidation();
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }

    setIsTesting(true);
    const portValue = Number.parseInt(form.port, 10);
    setTestMessage(null);
    setTestTone("idle");
    try {
      const request: TestConnectionRequest = {
        connectionId: mode === "edit" && initialConnection ? initialConnection.connectionId : "",
        driver: form.driver,
        host: form.driver === "sqlite" ? "" : form.host.trim(),
        port: form.driver === "sqlite" ? 0 : (Number.isNaN(portValue) ? 0 : portValue),
        databaseName: form.databaseName.trim(),
        username: form.driver === "sqlite" ? "" : form.username.trim(),
        sslMode: form.sslMode.trim(),
        password: form.password,
      };

      const result = await TestConnection(request);
      setTestMessage(result.message || "Connection test succeeded.");
      setTestTone("success");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Connection test failed.";
      setTestMessage(message);
      setTestTone("failed");
    } finally {
      setIsTesting(false);
    }
  };

  const onDriverChange = (value: string) => {
    const nextDriver = value as ConnectionDriver;
    setForm((prev) => ({
      ...prev,
      driver: nextDriver,
      port: defaultPort(nextDriver),
      host: nextDriver === "sqlite" ? "" : prev.host,
      username: nextDriver === "sqlite" ? "" : prev.username,
      password: nextDriver === "sqlite" ? "" : prev.password,
      rememberSecret: nextDriver === "sqlite" ? false : prev.rememberSecret,
    }));
    setErrors((prev) => ({
      ...prev,
      driver: undefined,
      host: undefined,
      port: undefined,
      username: undefined,
      password: undefined,
      form: undefined,
    }));
    setTestMessage(null);
    setTestTone("idle");
  };

  const isSqlite = form.driver === "sqlite";
  const isEdit = mode === "edit";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      aria-hidden={false}
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !isSaving &&
          !isConnecting &&
          !isTesting &&
          !isBrowsingSQLite
        ) {
          onOpenChange(false);
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="connection-dialog-title"
        className="w-full max-w-xl rounded-2xl border border-white/15 bg-slate-950 p-5 text-slate-100 shadow-[0_28px_90px_rgba(2,6,23,0.65)]"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="connection-dialog-title" className="text-lg font-semibold text-white">
              {isEdit ? "Edit Connection" : "Create Connection"}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {isSqlite
                ? isEdit
                  ? "Update a saved SQLite file path without leaving the workspace."
                  : "Choose a local SQLite database file without leaving the workspace."
                : isEdit
                  ? "Update a saved connection without leaving the workspace."
                  : "Add PostgreSQL, MySQL, or SQLite without leaving the workspace."}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={isSaving || isConnecting}
          >
            Close
          </Button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1">
            <FieldLabel htmlFor="connection-name">Connection Name</FieldLabel>
            <Input
              id="connection-name"
              value={form.name}
              onChange={(event) => setField("name", event.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "connection-name-error" : undefined}
              placeholder="Local PostgreSQL"
              required
            />
            <FieldError id="connection-name-error">{errors.name}</FieldError>
          </div>

          <div className="space-y-1">
            <FieldLabel htmlFor="connection-driver">Database Type</FieldLabel>
            <Select value={form.driver} onValueChange={onDriverChange}>
              <SelectTrigger
                id="connection-driver"
                className="w-full"
                aria-invalid={Boolean(errors.driver)}
                aria-describedby={errors.driver ? "connection-driver-error" : undefined}
              >
                <SelectValue placeholder="Select a database type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="postgres">PostgreSQL</SelectItem>
                <SelectItem value="mysql">MySQL</SelectItem>
                <SelectItem value="sqlite">SQLite</SelectItem>
              </SelectContent>
            </Select>
            <FieldError id="connection-driver-error">{errors.driver}</FieldError>
          </div>

          {!isSqlite && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <FieldLabel htmlFor="connection-host">Host</FieldLabel>
                <Input
                  id="connection-host"
                  value={form.host}
                  onChange={(event) => setField("host", event.target.value)}
                  aria-invalid={Boolean(errors.host)}
                  aria-describedby={errors.host ? "connection-host-error" : undefined}
                  placeholder="localhost"
                />
                <FieldError id="connection-host-error">{errors.host}</FieldError>
              </div>
              <div className="space-y-1">
                <FieldLabel htmlFor="connection-port">Port</FieldLabel>
                <Input
                  id="connection-port"
                  value={form.port}
                  onChange={(event) => setField("port", event.target.value)}
                  aria-invalid={Boolean(errors.port)}
                  aria-describedby={errors.port ? "connection-port-error" : undefined}
                  placeholder={defaultPort(form.driver)}
                  inputMode="numeric"
                />
                <FieldError id="connection-port-error">{errors.port}</FieldError>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <FieldLabel htmlFor="connection-database">
              {isSqlite ? "SQLite File Path" : "Database Name"}
            </FieldLabel>
            <div className="flex gap-2">
              <Input
                id="connection-database"
                value={form.databaseName}
                onChange={(event) => setField("databaseName", event.target.value)}
                aria-invalid={Boolean(errors.databaseName)}
                aria-describedby={errors.databaseName ? "connection-database-error" : undefined}
                placeholder={isSqlite ? "/path/to/database.db" : "postgres"}
              />
              {isSqlite ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onBrowseSQLite}
                  disabled={isSaving || isTesting || isConnecting || isBrowsingSQLite}
                >
                  {isBrowsingSQLite ? "Browsing..." : "Browse..."}
                </Button>
              ) : null}
            </div>
            {isSqlite ? (
              <p className="text-xs text-slate-400">
                Choose an existing local SQLite file or paste its path directly.
              </p>
            ) : null}
            <FieldError id="connection-database-error">{errors.databaseName}</FieldError>
          </div>

          {!isSqlite && (
            <>
              <div className="space-y-1">
                <FieldLabel htmlFor="connection-username">Username</FieldLabel>
                <Input
                  id="connection-username"
                  value={form.username}
                  onChange={(event) => setField("username", event.target.value)}
                  aria-invalid={Boolean(errors.username)}
                  aria-describedby={errors.username ? "connection-username-error" : undefined}
                  placeholder="dev"
                />
                <FieldError id="connection-username-error">{errors.username}</FieldError>
              </div>

              <div className="space-y-1">
                <FieldLabel htmlFor="connection-password">Password</FieldLabel>
                <Input
                  id="connection-password"
                  type="password"
                  value={form.password}
                  onChange={(event) => setField("password", event.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "connection-password-error" : undefined}
                  placeholder="••••••••"
                />
                <FieldError id="connection-password-error">{errors.password}</FieldError>
              </div>
            </>
          )}

          <div className="space-y-1">
            <FieldLabel htmlFor="connection-ssl-mode">SSL Mode (Optional)</FieldLabel>
            <Input
              id="connection-ssl-mode"
              value={form.sslMode}
              onChange={(event) => setField("sslMode", event.target.value)}
              placeholder={isSqlite ? "not required for SQLite" : "prefer / disable / require"}
            />
          </div>

          {!isSqlite && (
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                id="connection-remember-secret"
                type="checkbox"
                checked={form.rememberSecret}
                onChange={(event) => setField("rememberSecret", event.target.checked)}
              />
              Remember credentials in secure OS storage
            </label>
          )}

          <FieldError>{errors.form}</FieldError>
          {testMessage && (
            <p className={`text-sm ${testTone === "failed" ? "text-rose-300" : "text-emerald-300"}`}>
              {testMessage}
            </p>
          )}
          {intent === "connect" && testTone !== "success" ? (
            <p className="text-xs text-slate-400">
              Test this connection first, then open it into the active workspace.
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={onTestConnection}
              disabled={isSaving || isTesting || isConnecting || isBrowsingSQLite}
            >
              {isTesting ? "Testing..." : "Test Connection"}
            </Button>
            {onConnected ? (
              <Button
                type="button"
                variant="secondary"
                disabled={isSaving || isTesting || isConnecting || isBrowsingSQLite || testTone !== "success"}
                onClick={async () => {
                  const nextErrors = runValidation();
                  if (Object.keys(nextErrors).length > 0) {
                    focusFirstError(nextErrors);
                    return;
                  }

                  setIsConnecting(true);
                  try {
                    const portValue = Number.parseInt(form.port, 10);
                    const request: OpenConnectionRequest = {
                      connectionId: mode === "edit" && initialConnection ? initialConnection.connectionId : "",
                      name: form.name.trim(),
                      driver: form.driver,
                      host: form.driver === "sqlite" ? "" : form.host.trim(),
                      port: form.driver === "sqlite" ? 0 : (Number.isNaN(portValue) ? 0 : portValue),
                      databaseName: form.databaseName.trim(),
                      username: form.driver === "sqlite" ? "" : form.username.trim(),
                      sslMode: form.sslMode.trim(),
                      password: form.password,
                    };
                    const result = await OpenConnection(request);
                    onConnected({
                      connectionId: result.connectionId,
                      name: result.name || form.name.trim() || form.databaseName.trim(),
                    });
                    onOpenChange(false);
                  } catch (error) {
                    const message = error instanceof Error ? error.message : "Unable to open connection.";
                    setTestMessage(message);
                    setTestTone("failed");
                  } finally {
                    setIsConnecting(false);
                  }
                }}
              >
                {isConnecting ? "Opening..." : "Open Connection"}
              </Button>
            ) : null}
            <Button type="submit" disabled={isSaving || isTesting || isConnecting || isBrowsingSQLite}>
              {isSaving ? "Saving..." : isEdit ? "Save Changes" : "Save Connection"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
