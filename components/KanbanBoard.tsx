"use client";

import { useState, useCallback } from "react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import type { Stage } from "@prisma/client";
import { STAGE_CONFIG } from "./StageTag";
import { CustomerCard } from "./CustomerCard";
import { CustomerModal } from "./CustomerModal";

export type CustomerSummary = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  role: string | null;
  stage: Stage;
  updatedAt: string;
  emails: { sentAt: string; subject: string }[];
  interviews: { scheduledAt: string; meetLink: string | null }[];
};

const STAGES: Stage[] = ["NEW", "EMAIL_SENT", "REPLIED", "SCHEDULED", "INTERVIEWED"];

export function KanbanBoard({ initialCustomers }: { initialCustomers: CustomerSummary[] }) {
  const [customers, setCustomers] = useState(initialCustomers);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const byStage = useCallback(
    (stage: Stage) => customers.filter((c) => c.stage === stage),
    [customers]
  );

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;

    const newStage = destination.droppableId as Stage;
    setCustomers((prev) =>
      prev.map((c) => (c.id === draggableId ? { ...c, stage: newStage } : c))
    );

    try {
      await fetch(`/api/customers/${draggableId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: newStage }),
      });
    } catch {
      // Revert on error
      setCustomers((prev) =>
        prev.map((c) => (c.id === draggableId ? { ...c, stage: source.droppableId as Stage } : c))
      );
    }
  };

  const refreshCustomer = async (id: string) => {
    const res = await fetch(`/api/customers/${id}`);
    if (!res.ok) return;
    const updated = await res.json();
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updated } : c)));
  };

  const removeCustomer = (id: string) => {
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    setSelectedId(null);
  };

  return (
    <>
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-4 min-h-[calc(100vh-120px)]">
          {STAGES.map((stage) => {
            const config = STAGE_CONFIG[stage];
            const cards = byStage(stage);
            return (
              <div key={stage} className="flex flex-col shrink-0 w-72">
                {/* Column header */}
                <div className="flex items-center justify-between mb-3 px-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${config.bg.replace("bg-", "bg-")}`} />
                    <span className={`text-sm font-semibold ${config.text}`}>{config.label}</span>
                  </div>
                  <span className="text-xs bg-slate-100 text-slate-500 rounded-full px-2 py-0.5">
                    {cards.length}
                  </span>
                </div>

                {/* Droppable column */}
                <Droppable droppableId={stage}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`flex flex-col gap-2 flex-1 rounded-xl p-2 transition-colors min-h-[200px] ${
                        snapshot.isDraggingOver ? "bg-sky-50 border-2 border-dashed border-sky-200" : "bg-slate-100/60"
                      }`}
                    >
                      {cards.map((customer, index) => (
                        <Draggable key={customer.id} draggableId={customer.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                            >
                              <CustomerCard
                                customer={customer}
                                isDragging={snapshot.isDragging}
                                onClick={() => setSelectedId(customer.id)}
                              />
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}

                      {cards.length === 0 && !snapshot.isDraggingOver && (
                        <div className="flex items-center justify-center flex-1 text-slate-400 text-xs py-8">
                          No customers
                        </div>
                      )}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>

      {selectedId && (
        <CustomerModal
          customerId={selectedId}
          onClose={() => setSelectedId(null)}
          onUpdate={() => refreshCustomer(selectedId)}
          onDelete={() => removeCustomer(selectedId)}
        />
      )}
    </>
  );
}
