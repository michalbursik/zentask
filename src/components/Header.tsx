import {Box, Button, Flex, Text} from '@chakra-ui/react';
import {useState} from 'react';
import {errorMessage} from '../api/http';
import type {User} from '../auth/api';
import {useAuth} from '../auth/AuthProvider';
import {Feedback, Logo} from './Controls';

export function initials(first: string, last: string) {
  return [first, last]
    .map((name) => Array.from(name.trim())[0])
    .join('')
    .toUpperCase();
}

export function Header({user}: {user: User}) {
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
