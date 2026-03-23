import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  DeleteConnection,
  ListConnections,
  OpenConnection,
  ToggleFavorite,
} from "../../bindings/github.com/Mirai3103/aiodb-studio/connectionservice.ts";
import {
  OpenConnectionRequest,
  UpdateFavoriteRequest,
} from "../../bindings/github.com/Mirai3103/aiodb-studio/internal/connections/models.ts";

import { Button } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { ConnectionFormDialog } from "@/components/workspace/ConnectionFormDialog";
import { ActiveBadge } from "@/components/workspace/Badges";
import { ConnectionList } from "@/components/workspace/ConnectionList";
import {
  type ConnectionDTO,
  canOpenConnectionDirectly,
  favoriteConnections,
  findConnectionByID,
  recentConnections,
  removeConnectionFromList,
  sortConnectionsForWorkspace,
  upsertConnectionList,
} from "@/components/workspace/connection-form-logic";

export const Route = createFileRoute("/")({
  component: WorkspaceRoute,
});

export function WorkspaceRoute() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [dialogIntent, setDialogIntent] = useState<"manage" | "connect">("manage");
  const [selectedConnection, setSelectedConnection] = useState<ConnectionDTO | null>(null);
  const [connections, setConnections] = useState<ConnectionDTO[]>([]);
  const [isConnectionsLoading, setIsConnectionsLoading] = useState(true);
  const [connectionsError, setConnectionsError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isOpening, setIsOpening] = useState<string | null>(null);
  const [isFavoriteMutating, setIsFavoriteMutating] = useState<string | null>(null);
  const [activeConnection, setActiveConnection] = useState<{ connectionId: string; name: string } | null>(null);
  const [openError, setOpenError] = useState<{ connection: ConnectionDTO; message: string } | null>(null);
  const favorites = favoriteConnections(connections);
  const recents = recentConnections(connections);

  const refreshConnections = async (showLoading = false) => {
    if (showLoading) {
      setIsConnectionsLoading(true);
    }
    try {
      const results = await ListConnections();
      setConnections(sortConnectionsForWorkspace(results as ConnectionDTO[]));
      // Clear errors on success to avoid stale messaging
      setConnectionsError(null);
      setOpenError(null);
    } catch {
      setConnectionsError("Unable to load saved connections.");
    } finally {
      if (showLoading) {
        setIsConnectionsLoading(false);
      }
    }
  };

  useEffect(() => {
    let isMounted = true;
    void (async () => {
      setIsConnectionsLoading(true);
      try {
        const results = await ListConnections();
        if (isMounted) {
          setConnections(sortConnectionsForWorkspace(results as ConnectionDTO[]));
          setConnectionsError(null);
          setOpenError(null);
        }
      } catch {
        if (isMounted) {
          setConnectionsError("Unable to load saved connections.");
        }
      } finally {
        if (isMounted) {
          setIsConnectionsLoading(false);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);


  // Auto-clear errors
  useEffect(() => {
    if (connectionsError) {
      const timer = setTimeout(() => setConnectionsError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [connectionsError]);

  const handleOpenConnection = (connection: ConnectionDTO) => {
    if (isOpening) return;
    if (!canOpenConnectionDirectly(connection)) {
      setDialogIntent("connect");
      setSelectedConnection(connection);
      setOpenError(null);
      setConnectionsError(null);
      setIsCreateOpen(true);
      return;
    }

    const runOpen = async () => {
      setIsOpening(connection.connectionId);
      setOpenError(null);
      try {
        const request: OpenConnectionRequest = {
          connectionId: connection.connectionId,
        };
        const opened = await OpenConnection(request);
        setActiveConnection({
          connectionId: opened.connectionId,
          name: opened.name || connection.name,
        });
        setConnectionsError(null);
        await refreshConnections();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unable to open selected connection.";
        setOpenError({
          connection,
          message,
        });
        setConnectionsError(message);
      } finally {
        setIsOpening(null);
      }
    };

    void runOpen();
  };

  const handleToggleFavorite = (connection: ConnectionDTO) => {
    if (isFavoriteMutating) return;

    void (async () => {
      setIsFavoriteMutating(connection.connectionId);
      try {
        const request: UpdateFavoriteRequest = {
          connectionId: connection.connectionId,
          favorite: !connection.favorite,
        };
        const updated = (await ToggleFavorite(request)) as ConnectionDTO;
        setConnections((prev) => upsertConnectionList(prev, updated));
        setConnectionsError(null);
      } catch (error) {
        const action = connection.favorite ? "remove this favorite" : "mark this connection as a favorite";
        const fallback = `Unable to ${action}.`;
        setConnectionsError(error instanceof Error ? error.message : fallback);
      } finally {
        setIsFavoriteMutating(null);
      }
    })();
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-background font-sans text-slate-200">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/5 bg-slate-900/40 px-6 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/10 ring-1 ring-cyan-500/20">
            <div className="h-3 w-3 rounded-[2px] bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.4)]" />
          </div>
          <h1 className="text-sm font-semibold tracking-tight text-white">AIODB Studio</h1>
        </div>
        <div className="flex items-center gap-4">
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
          <div className="h-4 w-px bg-white/10" />
          <button className="text-[11px] font-medium uppercase tracking-widest text-slate-400 transition-colors hover:text-white">
            Settings
          </button>
        </div>
      </header>

      <main className="flex-1 px-6 py-8">
        <div className="mx-auto max-w-6xl">
          <section className="mb-10 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-white">Connections</h2>
              <p className="mt-1 text-sm text-slate-400">
                Manage your saved database profiles and credentials.
              </p>
            </div>
            <Button
              onClick={() => {
                setDialogIntent("manage");
                setSelectedConnection(null);
                setIsCreateOpen(true);
              }}
              className="bg-cyan-500 font-semibold shadow-lg shadow-cyan-500/20 hover:bg-cyan-400"
            >
              Add Connection
            </Button>
          </section>

          <section>
            {favorites.length > 0 || recents.length > 0 ? (
              <div className="mb-6 grid gap-4 lg:grid-cols-2">
                <QuickAccessPanel
                  title="Favorites"
                  subtitle="Pin frequently used connections for one-click access."
                  items={favorites}
                  emptyText="No favorites yet. Mark a saved connection to pin it here."
                  activeConnectionId={activeConnection?.connectionId ?? null}
                  openingConnectionId={isOpening}
                  onOpen={handleOpenConnection}
                />
                <QuickAccessPanel
                  title="Recent Connections"
                  subtitle="Resume recent database work without hunting through the full list."
                  items={recents}
                  emptyText="Saved connections appear here after you open them."
                  activeConnectionId={activeConnection?.connectionId ?? null}
                  openingConnectionId={isOpening}
                  onOpen={handleOpenConnection}
                />
              </div>
            ) : null}

            <ConnectionList
              connections={connections}
              isLoading={isConnectionsLoading}
              errorMessage={connectionsError}
              onEdit={(connection) => {
                setDialogIntent("manage");
                setSelectedConnection(connection as ConnectionDTO);
                setIsCreateOpen(true);
              }}
              onOpen={(connection) => handleOpenConnection(connection as ConnectionDTO)}
              onToggleFavorite={(connection) => handleToggleFavorite(connection as ConnectionDTO)}
              onDelete={(connection) => {
                if (isDeleting) return;

                const isConfirmed = window.confirm(
                  `Delete saved connection "${connection.name}"? This removes the saved profile and any stored credentials reference.`,
                );
                if (!isConfirmed) {
                  return;
                }

                void (async () => {
                  setIsDeleting(connection.connectionId);
                  try {
                    await DeleteConnection(connection.connectionId);
                    setConnections((prev) => removeConnectionFromList(prev, connection.connectionId));
                    setActiveConnection((prev) =>
                      prev?.connectionId === connection.connectionId ? null : prev,
                    );
                    setOpenError((prev) =>
                      prev?.connection.connectionId === connection.connectionId ? null : prev,
                    );
                    setConnectionsError(null);
                  } catch (error) {
                    const message =
                      error instanceof Error
                        ? error.message
                        : "Unable to delete saved connection.";
                    setConnectionsError(message);
                  } finally {
                    setIsDeleting(null);
                  }
                })();
              }}
              activeConnectionId={activeConnection?.connectionId ?? null}
              openingConnectionId={isOpening}
              favoriteMutationConnectionId={isFavoriteMutating}
            />
            {openError ? (
              <div className="mt-4 rounded-lg border border-rose-400/25 bg-rose-500/10 p-4">
                <p className="text-sm font-medium text-rose-100">{openError.message}</p>
                <p className="mt-1 text-xs text-rose-200/80">
                  Connection: <span className="font-semibold">{openError.connection.name}</span>
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (isOpening) return;
                      const connection = openError.connection;
                      void (async () => {
                      setIsOpening(connection.connectionId);
                      try {
                          const request: OpenConnectionRequest = {
                            connectionId: connection.connectionId,
                          };
                          const opened = await OpenConnection(request);
                          setActiveConnection({
                            connectionId: opened.connectionId,
                            name: opened.name || connection.name,
                          });
                          setOpenError(null);
                          setConnectionsError(null);
                          await refreshConnections();
                        } catch (error) {
                          const message =
                            error instanceof Error ? error.message : "Unable to open selected connection.";
                          setOpenError({ connection, message });
                          setConnectionsError(message);
                        } finally {
                          setIsOpening(null);
                        }
                      })();
                    }}
                  >
                    Retry
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      const text = openError.message;
                      try {
                        await navigator.clipboard.writeText(text);
                      } catch {
                        setConnectionsError("Unable to copy error message to clipboard.");
                      }
                    }}
                  >
                    Copy Error
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSelectedConnection(openError.connection);
                      setIsCreateOpen(true);
                    }}
                  >
                    Edit Connection
                  </Button>
                </div>
              </div>
            ) : null}
          </section>

          <ConnectionFormDialog
            open={isCreateOpen}
            onOpenChange={(open) => {
              setIsCreateOpen(open);
              if (!open) {
                setDialogIntent("manage");
              }
            }}
            mode={selectedConnection ? "edit" : "create"}
            intent={dialogIntent}
            initialConnection={selectedConnection}
            onSaved={(connection) => {
              setConnections((prev) => upsertConnectionList(prev, connection));
              setIsCreateOpen(false);
              setDialogIntent("manage");
            }}
            onConnected={(result) => {
              setActiveConnection({
                connectionId: result.connectionId,
                name: result.name,
              });
              setOpenError(null);
              setConnectionsError(null);
              void refreshConnections();
            }}
          />
        </div>
      </main>

      <footer className="mt-auto border-t border-white/5 bg-slate-900/20 px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
          <div className="flex gap-6">
            <span className="text-cyan-400/80">Ready</span>
            <span>
              {activeConnection
                ? `Active: ${findConnectionByID(connections, activeConnection.connectionId)?.name ?? activeConnection.name}`
                : "0 Connections Active"}
            </span>
          </div>
          <div className="flex gap-6">
            <span>v0.1.0-alpha</span>
            <span>Docs</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

type QuickAccessPanelProps = {
  title: string;
  subtitle: string;
  items: ConnectionDTO[];
  emptyText: string;
  activeConnectionId: string | null;
  openingConnectionId: string | null;
  onOpen: (connection: ConnectionDTO) => void;
};

function QuickAccessPanel({
  title,
  subtitle,
  items,
  emptyText,
  activeConnectionId,
  openingConnectionId,
  onOpen,
}: QuickAccessPanelProps) {
  return (
    <section className="rounded-2xl border border-white/10 bg-slate-950/40 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-100">{title}</h3>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-slate-300">
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">{emptyText}</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((connection) => (
            <div
              key={`${title}-${connection.connectionId}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-slate-900/50 px-4 py-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-white">{connection.name}</p>
                  <ActiveBadge active={activeConnectionId === connection.connectionId} />
                </div>
                <p className="mt-1 text-xs text-slate-400">{quickAccessDetail(connection)}</p>
              </div>
              <Button
                variant="secondary"
                size="xs"
                className="bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30"
                disabled={openingConnectionId === connection.connectionId}
                onClick={() => onOpen(connection)}
              >
                {openingConnectionId === connection.connectionId ? "Opening..." : "Open"}
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function quickAccessDetail(connection: ConnectionDTO) {
  if (connection.driver === "sqlite") {
    return connection.databaseName;
  }
  return `${connection.host} / ${connection.databaseName}`;
}
