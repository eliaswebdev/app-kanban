module ApplicationHelper
  def show_errors_for(object)
    return unless object.try(:errors).try(:any?)

    content_tag(:div, class: 'card border border-danger mb-5') do
      concat(content_tag(:div, class: 'card-header bg-danger mb-0') do
        concat(content_tag(:h3, class: 'card-title text-white mb-0') do
          if object.errors.count == 1
            concat '1 erro foi encontrado:'
          else
            concat "#{pluralize(object.errors.count, 'erros')} foram encontrados:"
          end
        end)
      end)
      concat(content_tag(:ul, class: 'list-group list-group-flush') do
        object.errors.full_messages.each do |msg|
          concat content_tag(:li, msg, class: 'list-group-item text-danger')
        end
      end)
    end
  end
end
