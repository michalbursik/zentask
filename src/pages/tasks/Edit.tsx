import {useApi} from '../../api/ApiProvider';
import {TaskForm} from '../../components/forms/TaskForm';
import {TaskHeading} from '../../components/tasks/TaskHeading';
import {FormProvider, useTaskForm} from '../../hooks/useTaskForm';
import {useTask} from '../../hooks/useTasks';
import {useTaskNavigation} from '../../routes';
import {PageLayout} from '../../layouts/PageLayout';
import type {Task} from '../../tasks';

export default function EditTask() {
  const {data: task, feedback} = useTask();

  return (
    <PageLayout {...feedback}>
      {task && (
        <>
          <TaskHeading title={task.title} taskKey={task.key} />
          <EditForm task={task} />
        </>
      )}
    </PageLayout>
  );
}

function EditForm({task}: {task: Task}) {
  const {tasks} = useApi();
  const {toTaskIndex, handleMissingTask} = useTaskNavigation();
  const form = useTaskForm(task);

  const onSubmit = () =>
    form.submit((values) => tasks.update(task.id, values), {
      onSuccess: () => toTaskIndex({state: {saved: true}}),
      onError: handleMissingTask,
    });

  return (
    <FormProvider form={form}>
      <TaskForm editing onSubmit={onSubmit} onCancel={toTaskIndex} />
    </FormProvider>
  );
}
