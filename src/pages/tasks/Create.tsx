import {useApi, useAfterWrites} from '../../api/ApiProvider';
import {TaskForm} from '../../components/forms/TaskForm';
import {TaskHeading} from '../../components/tasks/TaskHeading';
import {FormProvider, useTaskForm} from '../../hooks/useTaskForm';
import {useTaskNavigation} from '../../routes';
import {PageLayout} from '../../layouts/PageLayout';

export default function CreateTask() {
  const {tasks} = useApi();
  const {toTaskIndex, handleMissingTask} = useTaskNavigation();
  const form = useTaskForm({title: '', description: ''});
  useAfterWrites(form.setFailure);

  const onSubmit = () =>
    form.submit(tasks.create, {
      onSuccess: () => toTaskIndex({state: {saved: true}}),
      onError: handleMissingTask,
    });

  return (
    <PageLayout>
      <TaskHeading title="New task" />
      <FormProvider form={form}>
        <TaskForm onSubmit={onSubmit} onCancel={toTaskIndex} />
      </FormProvider>
    </PageLayout>
  );
}
