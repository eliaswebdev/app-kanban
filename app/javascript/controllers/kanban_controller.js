import { Controller } from "@hotwired/stimulus";

export default class extends Controller {
  connect() {
    this.setupCards();
    this.setupColumns();
  }

  setupCards() {
    this.element.querySelectorAll(".kanban-card").forEach((card) => {
      card.draggable = true;
      card.addEventListener("dragstart", this.dragStart.bind(this));
    });
  }

  setupColumns() {
    this.element.querySelectorAll(".kanban-tasks").forEach((column) => {
      column.addEventListener("dragover", this.dragOver.bind(this));
      column.addEventListener("drop", this.drop.bind(this));
    });
  }

  dragStart(event) {
    const el = event.currentTarget;
    const id = el.dataset.taskId;
    event.dataTransfer.setData("text/plain", id);
    event.dataTransfer.effectAllowed = "move";
  }

  dragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }

  async drop(event) {
    event.preventDefault();
    const taskId = event.dataTransfer.getData("text/plain");
    const column = event.currentTarget;
    const columnEl = column.closest(".kanban-column");
    const newStatus = columnEl && columnEl.dataset.status;
    if (!taskId || !newStatus) return;

    const card = this.element.querySelector(
      `.kanban-card[data-task-id='${taskId}']`,
    );
    if (!card) return;

    // Move in DOM immediately for responsive UX
    column.appendChild(card);

    // Send PATCH to update status on server
    const tokenMeta = document.querySelector('meta[name="csrf-token"]');
    const token = tokenMeta ? tokenMeta.content : "";
    try {
      const resp = await fetch(`/tasks/${taskId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRF-Token": token,
        },
        body: JSON.stringify({ task: { status: newStatus } }),
      });

      if (!resp.ok) {
        console.error("Failed to update task status", resp.status);
        // Optionally handle revert UI here
      }
    } catch (err) {
      console.error("Error updating task status", err);
    }
  }
}
