import {Box, Flex, IconButton, Menu, Portal, Text} from '@chakra-ui/react';
import {Link} from 'react-router-dom';
import {routes, useTaskNavigation} from '../../routes';
import type {Task, TaskActions} from '../../tasks';
import {Icon} from '../Controls';
import {TaskStatus} from './TaskStatus';

function QuickActions({task, actions}: {task: Task; actions: TaskActions}) {
  const {toTaskEdit} = useTaskNavigation();
  return (
    <Menu.Root
      positioning={{placement: 'bottom-end'}}
      onSelect={({value}) => {
        if (value === 'status') actions.onToggle(task);
        if (value === 'delete') actions.onDelete(task);
        if (value === 'edit') toTaskEdit(task.id);
      }}
    >
      <Menu.Trigger asChild>
        <IconButton
          variant="plain"
          color="text.secondary"
          aria-label={'More actions for ' + task.title}
          w="8"
          h="6"
          disabled={!!actions.pending[task.id]}
          _hover={{bg: 'fill.gray'}}
        >
          <Icon name="more" />
        </IconButton>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content bg="fill.white" color="text.primary" minW="150px" borderRadius="8px" p="1">
            <Menu.Item value="status">{task.done ? 'Mark as incomplete' : 'Complete'}</Menu.Item>
            <Menu.Item value="edit">
              <Icon name="edit" />
              Edit
            </Menu.Item>
            <Menu.Item value="delete" color="text.danger">
              <Icon name="delete" />
              Delete
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
}

export function TaskGroup({
  title,
  tasks,
  actions,
}: {
  title: string;
  tasks: Task[];
  actions: TaskActions;
}) {
  return (
    <Box as="section" mt="6" fontSize="text.small">
      <Text
        as="h2"
        fontWeight="heading.2"
        pb="2"
        borderBottomWidth="1px"
        borderColor="fill.grayHover"
      >
        {title}
      </Text>
      <ul>
        {tasks.map((task) => (
          <Flex as="li" key={task.id} gap="3" py="3" align="start">
            <TaskStatus
              task={task}
              busy={!!actions.pending[task.id]}
              onToggle={() => actions.onToggle(task)}
            />
            <Box asChild flex="1" minW="0">
              <Link to={routes.taskDetail(task.id)}>
                <Text
                  fontWeight="text.alternative"
                  color={task.done ? 'text.tertiary' : 'text.primary'}
                >
                  {task.title}
                  <Text
                    as="code"
                    fontFamily="mono"
                    fontSize="11px"
                    fontWeight="text.base"
                    lineHeight="normal"
                    color="text.tertiary"
                    ms="2"
                  >
                    {task.key}
                  </Text>
                </Text>
                {task.description && (
                  <Text color="text.tertiary" fontSize="12px" mt="2px">
                    {task.description}
                  </Text>
                )}
              </Link>
            </Box>
            <QuickActions task={task} actions={actions} />
          </Flex>
        ))}
      </ul>
    </Box>
  );
}
