import {Button, Flex, Text} from '@chakra-ui/react';
import {Icon} from '../../components/Controls';
import {TaskHeading} from '../../components/tasks/TaskHeading';
import {TaskStatus} from '../../components/tasks/TaskStatus';
import {useTask} from '../../hooks/useTasks';
import {PageLayout} from '../../layouts/PageLayout';
import {useTaskNavigation} from '../../routes';

export default function ShowTask() {
  const {data: task, actions, feedback} = useTask();
  const {toTaskEdit} = useTaskNavigation();
  const pending = task && actions.pending[task.id];

  return (
    <PageLayout {...feedback}>
      {task && (
        <>
          <TaskHeading title={task.title} taskKey={task.key} />
          <Text
            fontSize="text.small"
            color={task.description ? 'text.primary' : 'text.tertiary'}
            whiteSpace="pre-wrap"
            overflowWrap="anywhere"
            mb="6"
          >
            {task.description || 'No description.'}
          </Text>
          <Flex
            align="center"
            wrap="wrap"
            gap="3"
            mt="2"
            css={{'@media (max-width: 480px)': {'& > button': {width: '100%'}}}}
          >
            <Button disabled={!!pending} onClick={() => toTaskEdit(task.id)}>
              Edit <Icon name="edit" />
            </Button>
            <TaskStatus
              detail
              task={task}
              busy={pending === 'status'}
              disabled={!!pending}
              onToggle={() => actions.onToggle(task)}
            />
            <Button
              variant="subtle"
              color="text.danger"
              loading={pending === 'delete'}
              loadingText="Deleting…"
              disabled={!!pending}
              onClick={() => actions.onDelete(task)}
            >
              <Icon name="delete" />
              Delete
            </Button>
          </Flex>
        </>
      )}
    </PageLayout>
  );
}
