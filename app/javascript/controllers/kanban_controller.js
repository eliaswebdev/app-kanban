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
    const previousParent = card.parentNode;
    column.appendChild(card);

    // Send PATCH to update status on server
    const tokenMeta = document.querySelector('meta[name="csrf-token"]');
    const token = tokenMeta ? tokenMeta.content : "";
    try {
      const resp = await fetch(`/tasks/${taskId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/vnd.turbo-stream.html, application/json",
          "X-CSRF-Token": token,
        },
        body: JSON.stringify({ task: { status: newStatus } }),
      });

      const contentType = resp.headers.get("content-type") || "";
      if (resp.ok) {
        if (contentType.includes("text/vnd.turbo-stream.html")) {
          const text = await resp.text();
          if (
            window.Turbo &&
            typeof window.Turbo.renderStreamMessage === "function"
          ) {
            window.Turbo.renderStreamMessage(text);
          }
        }
        this.showToast("Task updated", "success");
      } else {
        // revert DOM move
        if (previousParent) previousParent.appendChild(card);
        this.showToast("Failed to update task", "error");
        console.error("Failed to update task status", resp.status);
      }
    } catch (err) {
      if (previousParent) previousParent.appendChild(card);
      this.showToast("Error updating task", "error");
      console.error("Error updating task status", err);
    }
  }

  showToast(message, type = "info") {
    const toast = document.createElement("div");
    toast.className = `kanban-toast kanban-toast--${type}`;
    toast.textContent = message;
    Object.assign(toast.style, {
      position: "fixed",
      top: "1rem",
      right: "1rem",
      background:
        type === "success" ? "#28a745" : type === "error" ? "#dc3545" : "#333",
      color: "white",
      padding: "0.5rem 1rem",
      borderRadius: "4px",
      boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
      zIndex: 9999,
      opacity: "0",
      transition: "opacity 150ms ease-in-out",
    });
    document.body.appendChild(toast);
    requestAnimationFrame(() => {
      toast.style.opacity = "1";
    });
    setTimeout(() => {
      toast.style.opacity = "0";
      setTimeout(() => toast.remove(), 200);
    }, 3000);
  }
}
