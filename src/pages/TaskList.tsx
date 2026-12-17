import {Box, Button, Checkbox, Flex, Text} from '@chakra-ui/react';
import {useEffect, useState} from 'react';
import {ApiError, errorMessage, request, User} from '../auth/api';
import {useAuth} from '../auth/AuthProvider';
import {Card, Feedback, Icon, Logo} from '../components/Controls';

type Todo = {key: string; title: string; description: string | null; done: boolean};

export function initials(first: string, last: string) {
  return [first, last]
    .map((name) => Array.from(name.trim())[0])
    .join('')
    .toUpperCase();
}

function Header({user}: {user: User}) {
  const {signOut} = useAuth();
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    setFailure('');
    try {
      await signOut();
    } catch (error) {
      setFailure(errorMessage(error));
      setBusy(false);
    }
  }

  return (
    <>
      <Flex
        as="header"
        className="task-header"
        justify="space-between"
        align="center"
        gap="2"
        py="6"
        fontSize="text.small"
      >
        <Logo />
        <details
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.currentTarget.open = false;
              e.currentTarget.querySelector('summary')?.focus();
            }
          }}
        >
          <summary>
            <span className="avatar" aria-hidden="true">
              {initials(user.first_name, user.last_name)}
            </span>
            <Text as="span" minW="0" truncate>
              {user.first_name} {user.last_name}
            </Text>
          </summary>
          <Box
            position="absolute"
            zIndex="dropdown"
            right="0"
            top="calc(100% + 8px)"
            minW="150px"
            p="1"
            borderRadius="8px"
            bg="fill.white"
            shadow="0 4px 16px {colors.text.primary/18}"
          >
            <Button
              variant="plain"
              w="full"
              justifyContent="start"
              px="3"
              py="2"
              borderRadius="6px"
              fontWeight="text.base"
              _hover={{bg: 'fill.gray'}}
              disabled={busy}
              onClick={logout}
            >
              {busy ? 'Logging out…' : 'Log out'}
            </Button>
          </Box>
        </details>
      </Flex>
      {failure && <Feedback message={failure} />}
    </>
  );
}

function Group({title, tasks}: {title: string; tasks: Todo[]}) {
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
          <Flex as="li" key={task.key} gap="3" py="3" align="start">
            <Checkbox.Root checked={task.done} readOnly mt="2px">
              <Checkbox.HiddenInput aria-readonly="true" aria-label={task.title} tabIndex={-1} />
              <Checkbox.Control
                borderRadius="full"
                borderWidth="1.5px"
                p="0"
                borderColor="border.gray"
                cursor="default"
                _checked={{bg: 'fill.brand', borderColor: 'fill.brand', color: 'text.white'}}
              >
                {task.done && <Icon name="check" />}
              </Checkbox.Control>
            </Checkbox.Root>
            <Box flex="1" minW="0">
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
            </Box>
          </Flex>
        ))}
      </ul>
    </Box>
  );
}

export function TaskList({user}: {user: User}) {
  const {expire} = useAuth();
  const [tasks, setTasks] = useState<Todo[]>();
  const [failure, setFailure] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      request<{todos: Todo[]}>('todos')
        .then(({todos}) => {
          if (active) setTasks(todos);
        })
        .catch((error) => {
          if (!active) return;
          if (error instanceof ApiError && error.status === 401) expire();
          else setFailure(errorMessage(error));
        });
    });
    return () => {
      active = false;
    };
  }, [attempt, expire]);

  const open = tasks?.filter((task) => !task.done) ?? [];
  const completed = tasks?.filter((task) => task.done) ?? [];
  return (
    <>
      <Header user={user} />
      <Card>
        <h1>Hello {user.first_name}!</h1>
        <Text fontSize="text.small" color="text.tertiary">
          {new Date().toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'})}
        </Text>
        {failure ? (
          <Feedback
            message={failure}
            retry={() => {
              setFailure('');
              setAttempt(attempt + 1);
            }}
          />
        ) : !tasks ? (
          <p role="status">Loading…</p>
        ) : (
          <>
            {open.length ? (
              <Group title="To-do" tasks={open} />
            ) : (
              <Box
                className="task-empty"
                mt="4"
                pt="2"
                pb="4"
                textAlign="center"
                fontSize="text.small"
              >
                <strong>You are amazing!</strong>
                <Text fontSize="12px" color="text.secondary">
                  There is no more task to do.
                </Text>
              </Box>
            )}
            {completed.length > 0 && <Group title="Completed" tasks={completed} />}
          </>
        )}
      </Card>
    </>
  );
}
