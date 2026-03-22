import type { ReactNode } from "react";

type ConnectionListItem = {
  connectionId: string;
  name: string;
  driver: string;
  host: string;
  databaseName: string;
};

type ConnectionListProps = {
  connections: ConnectionListItem[];
  isLoading: boolean;
  errorMessage: string | null;
  onEdit?: (connection: ConnectionListItem) => void;
  emptyState?: ReactNode;
};

function displayEngine(driver: string): string {
  if (driver === "postgres") return "PostgreSQL";
  if (driver === "mysql") return "MySQL";
  if (driver === "sqlite") return "SQLite";
  return driver;
}

function connectionDetail(connection: ConnectionListItem): string {
  if (connection.driver === "sqlite") {
    return connection.databaseName || "Local SQLite database";
  }
  const host = connection.host || "localhost";
  const database = connection.databaseName || "default";
  return `${host} • ${database}`;
}

export function ConnectionList({
  connections,
  isLoading,
  errorMessage,
  onEdit,
  emptyState,
}: ConnectionListProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center">
        <p className="text-sm text-slate-400">Loading saved connections...</p>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 px-4 py-6 text-left">
        <p className="text-sm font-medium text-rose-200">Failed to load connections</p>
        <p className="mt-1 text-xs leading-5 text-rose-100/85">{errorMessage}</p>
      </div>
    );
  }

  if (connections.length === 0) {
    return (
      <>
        {emptyState ?? (
          <div className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center">
            <p className="text-sm text-slate-500 italic">No saved connections yet.</p>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="space-y-3">
      {connections.map((connection) => (
        <div
          key={connection.connectionId}
          className="rounded-2xl border border-white/8 bg-white/[0.04] px-3 py-3 transition-colors hover:bg-white/[0.07]"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-medium text-white">{connection.name}</h2>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/10 bg-slate-900/70 px-2 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-200/80">
                {displayEngine(connection.driver)}
              </span>
              {onEdit && (
                <button
                  type="button"
                  className="rounded-md border border-white/15 px-2 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-200 transition-colors hover:bg-white/10"
                  onClick={() => onEdit(connection)}
                >
                  Edit
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-400">{connectionDetail(connection)}</p>
        </div>
      ))}
    </div>
  );
}
