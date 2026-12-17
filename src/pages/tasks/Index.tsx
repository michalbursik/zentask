import {Box, Button, Flex, Text} from '@chakra-ui/react';
import {Link} from 'react-router-dom';
import type {User} from '../../auth/api';
import {Icon} from '../../components/Controls';
import {TaskGroup} from '../../components/tasks/TaskGroup';
import {useTaskList} from '../../hooks/useTasks';
import {PageLayout} from '../../layouts/PageLayout';
import {routes} from '../../routes';

export default function TaskIndex({user}: {user: User}) {
  const {data: tasks = [], actions, feedback} = useTaskList();
  const open = tasks.filter((task) => !task.done);
  const completed = tasks.filter((task) => task.done);

  return (
    <PageLayout {...feedback}>
      <Flex justify="space-between" align="start" gap="3">
        <Box minW="0">
          <h1>Hello {user.first_name}!</h1>
          <Text fontSize="text.small" color="text.tertiary">
            {new Date().toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
        </Box>
        <Button asChild>
          <Link to={routes.taskCreate}>
            Add task <Icon name="add" />
          </Link>
        </Button>
      </Flex>
      {open.length ? (
        <TaskGroup actions={actions} title="To-do" tasks={open} />
      ) : (
        <Box className="task-empty" mt="4" pt="2" pb="4" textAlign="center" fontSize="text.small">
          <strong>You are amazing!</strong>
          <Text fontSize="12px" color="text.secondary">
            There is no more task to do.
          </Text>
        </Box>
      )}
      {completed.length > 0 && <TaskGroup actions={actions} title="Completed" tasks={completed} />}
    </PageLayout>
  );
}
