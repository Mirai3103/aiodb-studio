import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ListConnections } from "../../bindings/github.com/Mirai3103/aiodb-studio/connectionservice.js";

import { Button } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { ConnectionFormDialog } from "@/components/workspace/ConnectionFormDialog";
import { ConnectionList } from "@/components/workspace/ConnectionList";
import {
  type ConnectionDTO,
  upsertConnectionList,
} from "@/components/workspace/connection-form-logic";

const workspaceSurfaces = [
  {
    title: "Connections",
    description: "Create, save, and reopen local-first connection profiles without leaving the workspace.",
  },
  {
    title: "Query Tabs",
    description: "A dedicated editor region is ready for tabs, execution state, and results handling.",
  },
  {
    title: "Schema Explorer",
    description: "The sidebar layout already reserves persistent space for database structure navigation.",
  },
];

const upcomingSignals = [
  "No cloud bootstrap required",
  "Bridge-ready backend service in place",
  "Shell is prepared for connection setup",
];

export const Route = createFileRoute("/")({
  component: WorkspaceRoute,
});

function WorkspaceRoute() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [selectedConnection, setSelectedConnection] = useState<ConnectionDTO | null>(null);
  const [connections, setConnections] = useState<ConnectionDTO[]>([]);
  const [isLoadingConnections, setIsLoadingConnections] = useState(true);
  const [connectionsError, setConnectionsError] = useState<string | null>(null);

  const loadConnections = async () => {
    setIsLoadingConnections(true);
    setConnectionsError(null);
    try {
      const results = await ListConnections();
      if (Array.isArray(results)) {
        setConnections(results as ConnectionDTO[]);
      } else {
        setConnections([]);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load saved connections.";
      setConnectionsError(message);
    } finally {
      setIsLoadingConnections(false);
    }
  };

  useEffect(() => {
    void loadConnections();
  }, []);

  return (
    <div className="min-h-dvh bg-[radial-gradient(circle_at_top_left,rgba(103,232,249,0.12),transparent_28%),radial-gradient(circle_at_top_right,rgba(34,197,94,0.08),transparent_26%),linear-gradient(180deg,rgba(15,23,42,1),rgba(3,7,18,1))]">
      <div className="mx-auto flex min-h-dvh max-w-[1800px] flex-col px-4 py-4 text-slate-100 lg:px-6">
        <header className="relative z-20 mb-4 flex flex-col gap-3 rounded-[28px] border border-white/10 bg-white/6 px-4 py-4 shadow-[0_24px_80px_rgba(2,6,23,0.35)] backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between lg:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-200/80">aiodb-studio</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white lg:text-3xl">
              Desktop workspace shell
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-300">
              The starter UI has been replaced with a product-shaped shell that opens directly into the
              workspace and keeps connection setup inside the tool.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              className="bg-cyan-300 text-slate-950 hover:bg-cyan-200"
              onClick={() => {
                setDialogMode("create");
                setSelectedConnection(null);
                setIsCreateOpen(true);
              }}
            >
              Create Connection
            </Button>
            <Button size="sm" variant="outline" className="border-white/15 bg-white/5 text-slate-100 hover:bg-white/10">
              Import DSN
            </Button>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 lg:flex-row">
          <aside className="relative z-10 flex w-full shrink-0 flex-col rounded-[28px] border border-white/10 bg-slate-950/55 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-xl lg:w-[320px]">
            <div className="flex flex-col gap-6">
              <section>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-200/75">
                      Connection Library
                    </p>
                  </div>
                  <Kbd>+</Kbd>
                </div>

                <Separator className="my-4 bg-white/10" />

                <ConnectionList
                  connections={connections}
                  isLoading={isLoadingConnections}
                  errorMessage={connectionsError}
                  onEdit={(connection) => {
                    setDialogMode("edit");
                    setSelectedConnection(connection as ConnectionDTO);
                    setIsCreateOpen(true);
                  }}
                />
              </section>

              <section className="flex flex-1 flex-col">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-200/75">
                  Schema Explorer
                </p>
                <Separator className="my-4 bg-white/10" />
                <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 p-6 text-center">
                  <p className="text-xs font-medium text-slate-400">Object structure placeholder</p>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                    Tables, views, and schemas will load here once a connection is active.
                  </p>
                </div>
              </section>
            </div>

            <div className="mt-6 rounded-2xl border border-dashed border-white/12 bg-white/[0.03] p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-300">First action</p>
              <p className="mt-2 text-sm text-slate-400">
                Connection creation stays in-context here instead of sending users to a separate onboarding flow.
              </p>
            </div>
          </aside>

          <main className="flex min-h-[560px] flex-1 flex-col rounded-[32px] border border-white/10 bg-slate-950/45 p-4 shadow-[0_30px_120px_rgba(2,6,23,0.32)] backdrop-blur-xl lg:p-6">
            <section className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
              <div className="rounded-[28px] border border-white/8 bg-[linear-gradient(160deg,rgba(15,23,42,0.92),rgba(8,15,28,0.82))] p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-200/75">Workspace</p>
                <h2 className="mt-3 text-2xl font-semibold text-white">Ready for in-place connection setup</h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
                  Story 1.1 stops at the shell boundary on purpose. The layout is already shaped for connection
                  creation, query tabs, schema exploration, status feedback, and result rendering without dragging
                  demo content forward.
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {upcomingSignals.map((signal) => (
                    <span
                      key={signal}
                      className="rounded-full border border-emerald-300/20 bg-emerald-300/8 px-3 py-1 text-xs font-medium text-emerald-100"
                    >
                      {signal}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-[28px] border border-white/8 bg-white/[0.04] p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-200/75">Command Post</p>
                <div className="mt-4 space-y-4 text-sm text-slate-300">
                  <div>
                    <p className="font-medium text-white">Primary shortcut target</p>
                    <KbdGroup className="mt-2">
                      <Kbd>Ctrl</Kbd>
                      <Kbd>K</Kbd>
                    </KbdGroup>
                  </div>
                  <div>
                    <p className="font-medium text-white">Expected first move</p>
                    <p className="mt-2 text-slate-400">Open the connection workflow and keep the user inside the active workspace.</p>
                  </div>
                  <div>
                    <p className="font-medium text-white">Runtime stance</p>
                    <p className="mt-2 text-slate-400">Local-first, offline-friendly, and prepared for Go-backed long-running operations.</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="mt-4 grid flex-1 gap-4 md:grid-cols-3">
              {workspaceSurfaces.map((surface) => (
                <article
                  key={surface.title}
                  className="rounded-[26px] border border-white/8 bg-white/[0.04] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-300">{surface.title}</p>
                  <p className="mt-3 text-sm leading-6 text-slate-400">{surface.description}</p>
                </article>
              ))}
            </section>

            <footer className="mt-4 flex flex-col gap-3 rounded-[24px] border border-white/8 bg-slate-950/70 px-4 py-3 text-sm text-slate-400 md:flex-row md:items-center md:justify-between">
              <p>Status bar placeholder for connection state, query execution, and cancellation signals.</p>
              <p className="text-slate-500">No demo events. No cloud dependency. No separate onboarding page.</p>
            </footer>
          </main>
        </div>
      </div>

      <ConnectionFormDialog
        open={isCreateOpen}
        mode={dialogMode}
        initialConnection={selectedConnection}
        onOpenChange={(open) => {
          setIsCreateOpen(open);
          if (!open) {
            setDialogMode("create");
            setSelectedConnection(null);
          }
        }}
        onSaved={(savedConnection) => {
          setConnections((prev) => upsertConnectionList(prev, savedConnection));
          setConnectionsError(null);
          setIsLoadingConnections(false);
        }}
      />
    </div>
  );
}
