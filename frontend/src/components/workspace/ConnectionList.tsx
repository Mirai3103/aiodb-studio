import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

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
  activeConnectionId?: string | null;
  openingConnectionId?: string | null;
  onOpen?: (connection: ConnectionListItem) => void;
  onEdit?: (connection: ConnectionListItem) => void;
  onDelete?: (connection: ConnectionListItem) => void;
  emptyState?: ReactNode;
};

function displayEngine(driver: string) {
  switch (driver.toLowerCase()) {
    case "postgres":
      return "PostgreSQL";
    case "mysql":
      return "MySQL";
    case "sqlite":
      return "SQLite";
    default:
      return driver;
  }
}

function connectionDetail(connection: ConnectionListItem) {
  if (connection.driver === "sqlite") {
    return connection.databaseName;
  }
  return `${connection.host} / ${connection.databaseName}`;
}

export function ConnectionList({
  connections,
  isLoading,
  errorMessage,
  activeConnectionId = null,
  openingConnectionId = null,
  onOpen,
  onEdit,
  onDelete,
  emptyState,
}: ConnectionListProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center space-y-4 py-20 text-slate-400">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-500 border-t-cyan-400" />
        <p className="text-sm font-medium tracking-wide">Loading connections...</p>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-6 text-center text-rose-200">
        <p className="text-sm font-medium">{errorMessage}</p>
      </div>
    );
  }

  if (connections.length === 0) {
    return <div className="py-10">{emptyState}</div>;
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {connections.map((connection) => (
        <div
          key={connection.connectionId}
          className="group relative flex flex-col rounded-xl border border-white/10 bg-slate-900/40 p-5 transition-all hover:border-cyan-500/30 hover:bg-slate-900/60"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-medium text-white">{connection.name}</h2>
              {activeConnectionId === connection.connectionId ? (
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
                  Active
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/10 bg-slate-900/70 px-2 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-200/80">
                {displayEngine(connection.driver)}
              </span>
              {onOpen && (
                <Button
                  variant="secondary"
                  size="xs"
                  className="bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30"
                  disabled={openingConnectionId === connection.connectionId}
                  onClick={() => onOpen(connection)}
                >
                  {openingConnectionId === connection.connectionId ? "Opening..." : "Open"}
                </Button>
              )}
              {onEdit && (
                <Button
                  variant="outline"
                  size="xs"
                  className="border-white/15 text-slate-200 hover:bg-white/10"
                  onClick={() => onEdit(connection)}
                >
                  Edit
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="destructive"
                  size="xs"
                  className="border-rose-300/40 text-rose-100"
                  onClick={() => onDelete(connection)}
                >
                  Delete
                </Button>
              )}
            </div>
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-400">{connectionDetail(connection)}</p>
        </div>
      ))}
    </div>
  );
}
