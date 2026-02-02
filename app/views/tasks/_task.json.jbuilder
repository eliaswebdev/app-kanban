json.extract! task, :id, :company_id, :name, :description, :status, :created_at, :updated_at
json.url task_url(task, format: :json)
