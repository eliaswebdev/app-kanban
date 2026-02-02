class Task < ApplicationRecord
  ## ASSOCIATIONS
  belongs_to :company

  ## ENUMS
  # Backlog, In Progress, Review, Blocked, Done.
  enum :status, { backlog: 0, in_progress: 1, review: 2, blocked: 3, done: 4 }, default: :backlog

  ## VALIDATIONS
  validates :name, presence: true
  validates :status, presence: true, inclusion: { in: statuses.keys }

  after_update_commit :broadcast_kanban_board

  private

  def broadcast_kanban_board
    return unless company

    broadcast_replace_to "company_#{company.id}_kanban",
      target: "kanban-board",
      partial: "companies/kanban_board",
      locals: { company: company, tasks: company.tasks }
  end
end
