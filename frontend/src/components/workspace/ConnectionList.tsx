import type { ReactNode } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActiveBadge, FavoriteBadge } from "./Badges";

type ConnectionListItem = {
  connectionId: string;
  name: string;
  driver: string;
  host: string;
  databaseName: string;
  favorite?: boolean;
  lastUsedAt?: string;
};

type ConnectionListProps = {
  connections: ConnectionListItem[];
  isLoading: boolean;
  errorMessage: string | null;
  activeConnectionId?: string | null;
  openingConnectionId?: string | null;
  favoriteMutationConnectionId?: string | null;
  onOpen?: (connection: ConnectionListItem) => void;
  onEdit?: (connection: ConnectionListItem) => void;
  onDelete?: (connection: ConnectionListItem) => void;
  onToggleFavorite?: (connection: ConnectionListItem) => void;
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

function lastUsedLabel(lastUsedAt?: string) {
  if (!lastUsedAt) {
    return "Never opened";
  }

  const parsed = new Date(lastUsedAt);
  if (Number.isNaN(parsed.getTime())) {
    return "Last opened recently";
  }

  return `Last opened ${parsed.toLocaleString()}`;
}

export function ConnectionList({
  connections,
  isLoading,
  errorMessage,
  activeConnectionId = null,
  openingConnectionId = null,
  favoriteMutationConnectionId = null,
  onOpen,
  onEdit,
  onDelete,
  onToggleFavorite,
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
          className={`group relative flex flex-col rounded-xl border p-5 transition-all hover:bg-slate-900/60 ${
            connection.favorite
              ? "border-amber-400/30 bg-amber-500/5 hover:border-amber-300/40"
              : "border-white/10 bg-slate-900/40 hover:border-cyan-500/30"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-medium text-white">{connection.name}</h2>
              <FavoriteBadge favorite={!!connection.favorite} />
              <ActiveBadge active={activeConnectionId === connection.connectionId} />
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/10 bg-slate-900/70 px-2 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-200/80">
                {displayEngine(connection.driver)}
              </span>
              {onToggleFavorite && (
                <Button
                  variant={connection.favorite ? "secondary" : "outline"}
                  size="xs"
                  className={
                    connection.favorite
                      ? "bg-amber-400/15 text-amber-100 hover:bg-amber-400/20"
                      : "border-white/15 text-slate-200 hover:bg-white/10"
                  }
                  disabled={favoriteMutationConnectionId === connection.connectionId}
                  onClick={() => onToggleFavorite(connection)}
                >
                  <Star className={connection.favorite ? "fill-current" : ""} />
                  {favoriteMutationConnectionId === connection.connectionId
                    ? "Saving..."
                    : connection.favorite
                      ? "Unfavorite"
                      : "Favorite"}
                </Button>
              )}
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
          <p className="mt-1 text-[11px] text-slate-500">{lastUsedLabel(connection.lastUsedAt)}</p>
        </div>
      ))}
    </div>
  );
}
