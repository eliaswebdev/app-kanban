import { Controller } from "@hotwired/stimulus";

export default class extends Controller {
  connect() {
    this.setupCards();
    this.setupColumns();
    this.placeholder = null;
    this._dragImage = null;
  }

  setupCards() {
    this.element.querySelectorAll(".kanban-card").forEach((card) => {
      card.draggable = true;
      card.removeEventListener("dragstart", this._dragStart);
      this._dragStart = this.dragStart.bind(this);
      card.addEventListener("dragstart", this._dragStart);

      // ensure dragend cleans up visual state
      card.removeEventListener("dragend", this._dragEnd);
      this._dragEnd = this.dragEnd.bind(this);
      card.addEventListener("dragend", this._dragEnd);
    });
  }

  setupColumns() {
    this.element.querySelectorAll(".kanban-tasks").forEach((column) => {
      column.removeEventListener("dragover", this._dragOver);
      column.removeEventListener("drop", this._drop);
      column.removeEventListener("dragenter", this._dragEnter);
      column.removeEventListener("dragleave", this._dragLeave);
      this._dragOver = this.dragOver.bind(this);
      this._drop = this.drop.bind(this);
      this._dragEnter = this.dragEnter.bind(this);
      this._dragLeave = this.dragLeave.bind(this);
      column.addEventListener("dragover", this._dragOver);
      column.addEventListener("drop", this._drop);
      column.addEventListener("dragenter", this._dragEnter);
      column.addEventListener("dragleave", this._dragLeave);
    });
  }

  toggleNewForm(event) {
    const btn = event.currentTarget;
    const column = btn.closest(".kanban-column");
    if (!column) return;
    const form = column.querySelector(".kanban-new-task");
    if (!form) return;
    const isHidden = form.hasAttribute("hidden");
    if (isHidden) form.removeAttribute("hidden");
    else form.setAttribute("hidden", "");
  }

  openNewModal(event) {
    const btn = event.currentTarget;
    const status = btn.dataset.status;
    const modal = document.getElementById("kanban-new-task-modal");
    if (!modal) return;
    const statusField = modal.querySelector("#kanban_task_status");
    if (statusField) statusField.value = status;
    modal.removeAttribute("hidden");
    document.body.classList.add("kanban-modal-open");
  }

  closeModal() {
    const modal = document.getElementById("kanban-new-task-modal");
    if (!modal) return;
    modal.setAttribute("hidden", "");
    document.body.classList.remove("kanban-modal-open");
  }

  onFormSubmitEnd(event) {
    const success = event.detail && event.detail.success;

    if (success) {
      this.closeModal();
      this.showToast("Task created", "success");
    } else {
      this.showToast("Failed to create task", "error");
    }
  }

  dragStart(event) {
    const el = event.currentTarget;
    const id = el.dataset.taskId;
    event.dataTransfer.setData("text/plain", id);
    event.dataTransfer.effectAllowed = "move";
    el.classList.add("dragging");
    el.setAttribute("aria-grabbed", "true");

    // Create a nicer drag image (clone) so visual is clearer while dragging
    try {
      const clone = el.cloneNode(true);

      clone.style.width = `${el.offsetWidth}px`;
      clone.style.boxShadow = "0 12px 30px rgba(0,0,0,0.22)";
      clone.style.opacity = "0.95";
      clone.style.background =
        window.getComputedStyle(el).backgroundColor || "#fff";
      clone.style.position = "absolute";
      clone.style.top = "-9999px";
      document.body.appendChild(clone);
      this._dragImage = clone;
      const rect = event.currentTarget.getBoundingClientRect();
      const offsetX =
        event.offsetX !== undefined ? event.offsetX : rect.width / 2;
      const offsetY =
        event.offsetY !== undefined ? event.offsetY : rect.height / 2;
      event.dataTransfer.setDragImage(clone, offsetX, offsetY);
    } catch (e) {
      // ignore drag image failures
    }
  }

  dragEnd(event) {
    const el = event.currentTarget;

    if (el) {
      el.classList.remove("dragging");
      el.removeAttribute("aria-grabbed");
    }

    if (this._dragImage) {
      this._dragImage.remove();
      this._dragImage = null;
    }

    this.removePlaceholder();
  }

  dragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const column = event.currentTarget;
    // show placeholder in appropriate position
    const after = this.getDragAfterElement(column, event.clientY);

    if (!this.placeholder) {
      this.placeholder = document.createElement("div");
      this.placeholder.className = "kanban-placeholder";
    }

    if (after == null) {
      column.appendChild(this.placeholder);
    } else {
      column.insertBefore(this.placeholder, after);
    }
  }

  dragEnter(event) {
    const column = event.currentTarget;
    column.closest(".kanban-column")?.classList.add("kanban-column--over");
  }

  dragLeave(event) {
    const column = event.currentTarget;
    // if leaving to child, ignore; otherwise remove visual
    const related = event.relatedTarget;

    if (!column.contains(related)) {
      column.closest(".kanban-column")?.classList.remove("kanban-column--over");
      this.removePlaceholder();
    }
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

    const previousParent = card.parentNode;

    // Insert at placeholder position if present
    if (this.placeholder && this.placeholder.parentNode === column) {
      column.replaceChild(card, this.placeholder);
    } else {
      column.appendChild(card);
    }

    column.closest(".kanban-column")?.classList.remove("kanban-column--over");
    this.removePlaceholder();

    // ensure dragged card stops showing dragging state
    card.classList.remove("dragging");
    card.removeAttribute("aria-grabbed");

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

        body: JSON.stringify({
          task: {
            status: newStatus,
          },
        }),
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
        // try to surface server error message for debugging
        let bodyText = "";
        try {
          bodyText = await resp.text();
        } catch (e) {
          bodyText = `<no body: ${e}>`;
        }
        if (previousParent) previousParent.appendChild(card);
        this.showToast("Failed to update task", "error");
        console.error("Failed to update task status", resp.status, bodyText);
      }
    } catch (err) {
      if (previousParent) previousParent.appendChild(card);
      this.showToast("Error updating task", "error");
      console.error("Error updating task status", err);
    }
  }

  removePlaceholder() {
    if (this.placeholder && this.placeholder.parentNode) {
      this.placeholder.parentNode.removeChild(this.placeholder);
    }

    this.placeholder = null;
  }

  getDragAfterElement(column, y) {
    const draggableElements = [
      ...column.querySelectorAll(".kanban-card:not(.dragging)"),
    ];

    for (const child of draggableElements) {
      const box = child.getBoundingClientRect();
      const midpoint = box.top + box.height / 2;
      if (y < midpoint) return child;
    }

    return null;
  }

  showToast(message, type = "info") {
    const toast = document.createElement("div");

    toast.className = `kanban-toast kanban-toast--$ {
      type
    }

    `;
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

    setTimeout(
      () => {
        toast.style.opacity = "0";
        setTimeout(() => toast.remove(), 200);
      },

      3000,
    );
  }
}
