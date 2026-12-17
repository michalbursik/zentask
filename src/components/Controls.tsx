import {
  Button,
  Card as ChakraCard,
  Field as ChakraField,
  IconButton,
  Input,
  InputGroup,
  InputProps,
  Text,
} from '@chakra-ui/react';
import {ReactNode, useState} from 'react';

export function Logo() {
  return <div className="logo" role="img" aria-label="Zentask" />;
}

export function Icon({name}: {name: 'show' | 'hide' | 'forward' | 'check'}) {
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

export function Feedback({message, retry}: {message: string; retry?: () => void}) {
  return (
    <Text as="div" role="alert" color="text.danger" fontSize="12px" className="error">
      {message}
      {retry && (
        <Button ms="3" onClick={retry}>
          Retry
        </Button>
      )}
    </Text>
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
