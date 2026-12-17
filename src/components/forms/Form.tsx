import {Button, Flex, Kbd} from '@chakra-ui/react';
import type {ChangeEvent, ReactNode} from 'react';
import {Feedback, Icon} from '../Controls';
import type {Form as FormState} from '../../hooks/useForm';

export function textField<K extends string>(
  form: Pick<FormState<Record<K, string>>, 'values' | 'pending' | 'errors' | 'change'>,
  name: K
) {
  return {
    name,
    value: form.values[name],
    readOnly: form.pending,
    error: form.errors[name],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      form.change(name, event.target.value),
  };
}

type Props = {
  form: Pick<FormState<object>, 'pending' | 'failure' | 'canSubmit' | 'isDirty' | 'discard'>;
  editing?: boolean;
  onSubmit: () => void;
  onCancel: () => void;
  submitLabel: string;
  submitOnShiftEnter?: boolean;
  children: ReactNode;
};

export function Form({
  children,
  form,
  editing,
  onSubmit,
  onCancel,
  submitLabel,
  submitOnShiftEnter,
}: Props) {
  return (
    <form
      noValidate
      aria-busy={form.pending}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || event.defaultPrevented) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          if (form.pending || event.repeat) return;
          if (editing && form.isDirty) form.discard();
          else onCancel();
        } else if (
          submitOnShiftEnter &&
          event.key === 'Enter' &&
          event.shiftKey &&
          !event.altKey &&
          !event.ctrlKey &&
          !event.metaKey &&
          (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement)
        ) {
          event.preventDefault();
          if (form.canSubmit && !event.repeat) event.currentTarget.requestSubmit();
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (form.canSubmit) onSubmit();
      }}
    >
      {children}
      {form.failure && <Feedback message={form.failure} />}
      <FormActions
        form={form}
        editing={editing}
        onCancel={onCancel}
        submitLabel={submitLabel}
        submitOnShiftEnter={submitOnShiftEnter}
      />
    </form>
  );
}

function FormActions({
  form,
  editing,
  onCancel,
  submitLabel,
  submitOnShiftEnter,
}: Pick<Props, 'form' | 'editing' | 'onCancel' | 'submitLabel' | 'submitOnShiftEnter'>) {
  return (
    <Flex
      gap="3"
      justify="space-between"
      mt="2"
      css={{'@media (max-width: 480px)': {flexDirection: 'column-reverse'}}}
    >
      <Button
        type="button"
        disabled={form.pending || (editing && !form.isDirty)}
        variant="subtle"
        onClick={editing ? form.discard : () => onCancel()}
      >
        {editing ? 'Discard changes' : 'Cancel'}
      </Button>
      <Button
        type="submit"
        disabled={!form.canSubmit}
        loading={form.pending}
        aria-keyshortcuts={submitOnShiftEnter ? 'Shift+Enter' : undefined}
      >
        {submitLabel}
        {submitOnShiftEnter ? (
          <Kbd
            aria-hidden="true"
            variant="plain"
            size="sm"
            bg="fill.white/20"
            color="inherit"
            px="1.5"
            borderRadius="4px"
          >
            Shift + Enter
          </Kbd>
        ) : (
          <Icon name="forward" />
        )}
      </Button>
    </Flex>
  );
}
