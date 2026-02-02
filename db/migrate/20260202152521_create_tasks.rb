class CreateTasks < ActiveRecord::Migration[8.1]
  def change
    create_table :tasks do |t|
      t.belongs_to :company, null: false, foreign_key: true
      t.string :name
      t.text :description
      t.integer :status

      t.timestamps
    end
  end
end
