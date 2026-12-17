import {useFormContext} from '../../hooks/useTaskForm';
import {Field, TextareaField} from '../Controls';
import {Form, textField} from './Form';

type Props = {editing?: boolean; onSubmit: () => void; onCancel: () => void};

export function TaskForm({editing = false, onSubmit, onCancel}: Props) {
  const form = useFormContext();

  return (
    <Form
      form={form}
      editing={editing}
      onSubmit={onSubmit}
      onCancel={onCancel}
      submitLabel={editing ? 'Save changes' : 'Create task'}
      submitOnShiftEnter
    >
      <Field {...textField(form, 'title')} label="Task name" autoFocus />
      <TextareaField {...textField(form, 'description')} label="Description (Optional)" />
    </Form>
  );
}
