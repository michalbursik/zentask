import {Checkbox, Spinner} from '@chakra-ui/react';
import type {Task} from '../../tasks';
import {Icon} from '../Controls';

export function TaskStatus({
  task,
  busy,
  disabled = busy,
  onToggle,
  detail = false,
}: {
  task: Task;
  busy: boolean;
  disabled?: boolean;
  onToggle: () => void;
  detail?: boolean;
}) {
  return (
    <Checkbox.Root
      checked={task.done}
      disabled={disabled}
      aria-busy={busy}
      onCheckedChange={onToggle}
      onClick={(event) => event.stopPropagation()}
      mt={detail ? '0' : '2px'}
      px={detail ? '2' : '0'}
      gap="2"
      flexShrink="0"
      cursor="pointer"
      _disabled={{cursor: 'not-allowed'}}
    >
      {/* Keep the native input at its saved value until the server confirms the change. */}
      <Checkbox.HiddenInput
        onClick={(event) => event.preventDefault()}
        aria-label={detail ? undefined : `Toggle ${task.title}`}
      />
      <Checkbox.Control
        boxSize="20px"
        borderRadius="full"
        borderWidth="1.5px"
        p="0"
        borderColor="border.gray"
        bg="fill.white"
        focusRingColor="border.brand"
        _checked={{bg: 'fill.brand', borderColor: 'fill.brand', color: 'text.white'}}
      >
        {busy ? (
          <Spinner size="xs" color={task.done ? 'text.white' : 'fill.brand'} aria-hidden="true" />
        ) : (
          task.done && <Icon name="check" />
        )}
      </Checkbox.Control>
      {detail && (
        <Checkbox.Label fontSize="text.small" fontWeight="text.alternative" color="text.primary">
          {task.done ? 'Mark as incomplete' : 'Mark as completed'}
        </Checkbox.Label>
      )}
    </Checkbox.Root>
  );
}
