import {Box, Flex, IconButton} from '@chakra-ui/react';
import {useEffect, useSyncExternalStore} from 'react';
import {Helmet} from 'react-helmet-async';
import {AuthProvider, useAuth} from './auth/AuthProvider';
import {AuthPage} from './pages/AuthPage';
import {TaskList} from './pages/TaskList';

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function Pages() {
  const {user, notice, dismiss, pending} = useAuth();
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const guestPage = pending ?? (hash === '#/register' ? 'register' : 'login');
  const page = user ? 'app' : guestPage;
  const register = page === 'register';

  useEffect(() => {
    if (hash !== '#/' + page) window.location.replace('#/' + page);
  }, [page, hash]);

  return (
    <>
      <Helmet title={(user ? 'Tasks' : register ? 'Register' : 'Log in') + ' - Zentask'} />
      {notice && (
        <Flex
          role="status"
          layerStyle="notice"
          mt="5"
          align="center"
          justify="space-between"
          gap="3"
        >
          {notice}
          <IconButton
            variant="plain"
            aria-label="Dismiss"
            onClick={dismiss}
            fontSize="heading.3"
            fontWeight="text.base"
            px="1"
          >
            ×
          </IconButton>
        </Flex>
      )}
      {user ? <TaskList user={user} key={user.id} /> : <AuthPage key={page} register={register} />}
    </>
  );
}

export default function App() {
  return (
    <Box
      as="main"
      display="flow-root"
      maxW="760px"
      mx="auto"
      px="4"
      pb="12"
      overflowWrap="anywhere"
    >
      <AuthProvider>
        <Pages />
      </AuthProvider>
    </Box>
  );
}
