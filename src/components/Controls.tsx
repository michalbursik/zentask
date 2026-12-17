import {
  Alert,
  Button,
  Card as ChakraCard,
  Center,
  Field as ChakraField,
  IconButton,
  Input,
  InputGroup,
  InputProps,
  Spinner,
  Textarea,
  TextareaProps,
  VisuallyHidden,
} from '@chakra-ui/react';
import {ReactNode, useState} from 'react';

export function Loading() {
  return (
    <Center role="status" py="12">
      <Spinner size="xl" borderWidth="3px" color="fill.brand" aria-hidden="true" />
      <VisuallyHidden>Loading…</VisuallyHidden>
    </Center>
  );
}

export function Logo() {
  return <div className="logo" role="img" aria-label="Zentask" />;
}

export function Icon({
  name,
}: {
  name: 'show' | 'hide' | 'forward' | 'check' | 'backwards' | 'add' | 'more' | 'edit' | 'delete';
}) {
  return <span className={`icon icon-${name}`} aria-hidden="true" />;
}

export function Card({children}: {children: ReactNode}) {
  return (
    <ChakraCard.Root
      as="section"
      variant="elevated"
      bg="fill.white"
      color="text.primary"
      borderRadius="16px"
      shadow="0 1px 2px {colors.text.primary/5}"
      overflowWrap="anywhere"
    >
      <ChakraCard.Body css={{'@media (max-width: 480px)': {padding: '4'}}}>
        {children}
      </ChakraCard.Body>
    </ChakraCard.Root>
  );
}

type FeedbackProps = {
  message: string;
  status?: 'error' | 'info';
  retry?: () => void;
  onDismiss?: () => void;
};

export function Feedback({message, status = 'error', retry, onDismiss}: FeedbackProps) {
  const error = status === 'error';
  return (
    <Alert.Root
      status={status}
      role={error ? 'alert' : 'status'}
      alignItems="center"
      gap="3"
      borderRadius="12px"
      bg={error ? 'border.danger/8' : 'fill.brand/10'}
      color="text.primary"
      fontSize="text.small"
      mb="4"
    >
      <Alert.Indicator color={error ? 'text.danger' : 'fill.brand'} aria-hidden="true" />
      <Alert.Description flex="1" minW="0" overflowWrap="anywhere">
        {message}
      </Alert.Description>
      {retry && (
        <Button type="button" size="sm" onClick={retry}>
          Retry
        </Button>
      )}
      {onDismiss && (
        <IconButton
          type="button"
          variant="plain"
          aria-label="Dismiss"
          onClick={onDismiss}
          boxSize="7"
          fontSize="heading.3"
        >
          ×
        </IconButton>
      )}
    </Alert.Root>
  );
}

type FieldProps = InputProps & {name: string; label: string; error?: string};

export function Field({name, label, error, type, ...props}: FieldProps) {
  const [shown, setShown] = useState(false);
  const toggle = type === 'password' && (
    <IconButton
      variant="plain"
      boxSize="10"
      color="text.primary"
      aria-label={shown ? 'Hide password' : 'Show password'}
      onClick={() => setShown(!shown)}
    >
      <Icon name={shown ? 'hide' : 'show'} />
    </IconButton>
  );

  return (
    <ChakraField.Root
      id={name}
      ids={{errorText: name + '-error'}}
      required
      invalid={Boolean(error)}
      gap="1"
      mb="4"
    >
      <ChakraField.Label display="block" fontSize="12px" fontWeight="text.base" lineHeight="1.5">
        <ChakraField.RequiredIndicator color="text.danger" /> {label}
      </ChakraField.Label>
      <InputGroup endElement={toggle} endElementProps={{px: '1px'}}>
        <Input
          name={name}
          type={shown ? 'text' : type}
          pe={toggle ? '52px' : undefined}
          {...props}
        />
      </InputGroup>
      {error && (
        <ChakraField.ErrorText
          role="alert"
          color="text.danger"
          fontWeight="text.base"
          lineHeight="1.5"
        >
          {error}
        </ChakraField.ErrorText>
      )}
    </ChakraField.Root>
  );
}

type TextareaFieldProps = TextareaProps & {name: string; label: string; error?: string};

export function TextareaField({name, label, error, ...props}: TextareaFieldProps) {
  return (
    <ChakraField.Root mb="4" gap="1" invalid={!!error}>
      <ChakraField.Label fontSize="12px" fontWeight="text.base">
        {label}
      </ChakraField.Label>
      <Textarea
        name={name}
        minH="96px"
        resize="vertical"
        fontSize="text.small"
        lineHeight="1.5"
        px="3"
        py="2.5"
        bg="fill.white"
        borderColor="border.gray"
        borderRadius="4px"
        focusRingColor="border.brand"
        {...props}
      />
      <ChakraField.ErrorText role="alert" color="text.danger">
        {error}
      </ChakraField.ErrorText>
    </ChakraField.Root>
  );
}
