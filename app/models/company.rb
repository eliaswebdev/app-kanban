class Company < ApplicationRecord
  ## ASSOCIATIONS
  has_many :tasks, dependent: :destroy

  ## VALIDATIONS
  validates :name, presence: true
end
