import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  DeleteConnection,
  ListConnections,
  OpenConnection,
} from "../../bindings/github.com/Mirai3103/aiodb-studio/connectionservice.js";
import { OpenConnectionRequest } from "../../bindings/github.com/Mirai3103/aiodb-studio/internal/connections/models.js";

import { Button } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { ConnectionFormDialog } from "@/components/workspace/ConnectionFormDialog";
import { ConnectionList } from "@/components/workspace/ConnectionList";
import {
  type ConnectionDTO,
  canOpenConnectionDirectly,
  findConnectionByID,
  removeConnectionFromList,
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
  const [activeConnection, setActiveConnection] = useState<{ connectionId: string; name: string } | null>(null);
  const [openError, setOpenError] = useState<{ connection: ConnectionDTO; message: string } | null>(null);

  useEffect(() => {
    let isMounted = true;
    void (async () => {
      try {
        const results = await ListConnections();
        if (isMounted) {
          setConnections(results as ConnectionDTO[]);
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
            <ConnectionList
              connections={connections}
              isLoading={isConnectionsLoading}
              errorMessage={connectionsError}
              onEdit={(connection) => {
                setDialogIntent("manage");
                setSelectedConnection(connection as ConnectionDTO);
                setIsCreateOpen(true);
              }}
              onOpen={(connection) => {
                if (isOpening) return;
                if (!canOpenConnectionDirectly(connection as ConnectionDTO)) {
                  setDialogIntent("connect");
                  setSelectedConnection(connection as ConnectionDTO);
                  setOpenError(null);
                  setConnectionsError(null);
                  setIsCreateOpen(true);
                  return;
                }

                const runOpen = async () => {
                  setIsOpening(connection.connectionId);
                  setOpenError(null);
                  try {
                    const request = new OpenConnectionRequest({
                      connectionId: connection.connectionId,
                    });
                    const opened = await OpenConnection(request);
                    setActiveConnection({
                      connectionId: opened.connectionId,
                      name: opened.name || connection.name,
                    });
                    setConnectionsError(null);
                  } catch (error) {
                    const message =
                      error instanceof Error ? error.message : "Unable to open selected connection.";
                    setOpenError({
                      connection: connection as ConnectionDTO,
                      message,
                    });
                    setConnectionsError(message);
                  } finally {
                    setIsOpening(null);
                  }
                };

                void runOpen();
              }}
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
                          const request = new OpenConnectionRequest({
                            connectionId: connection.connectionId,
                          });
                          const opened = await OpenConnection(request);
                          setActiveConnection({
                            connectionId: opened.connectionId,
                            name: opened.name || connection.name,
                          });
                          setOpenError(null);
                          setConnectionsError(null);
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
