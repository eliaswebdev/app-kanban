class Task < ApplicationRecord
  ## ASSOCIATIONS
  belongs_to :company

  ## ENUMS
  # Backlog, In Progress, Review, Blocked, Done.
  enum :status, { backlog: 0, in_progress: 1, review: 2, blocked: 3, done: 4 }, default: :backlog

  ## VALIDATIONS
  validates :name, presence: true
  validates :status, presence: true, inclusion: { in: statuses.keys }
end
