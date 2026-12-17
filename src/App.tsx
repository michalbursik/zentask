import {Box} from '@chakra-ui/react';
import {useEffect} from 'react';
import {BrowserRouter, useLocation, useNavigate} from 'react-router-dom';
import {routes} from './routes';
import {Helmet} from 'react-helmet-async';
import {ApiProvider} from './api/ApiProvider';
import {AuthProvider, useAuth} from './auth/AuthProvider';
import {Feedback} from './components/Controls';
import {AuthPage} from './pages/AuthPage';
import {TaskPages} from './pages/TaskPages';

function Pages() {
  const {user, notice, showNotice, pending, expire} = useAuth();
  const {pathname} = useLocation();
  const navigate = useNavigate();
  const register = pending ? pending === 'register' : pathname === routes.register;
  const guestPath = register ? routes.register : routes.login;

  useEffect(() => {
    if (user || pathname === guestPath) return;
    if (!pending && !notice && pathname !== '/') {
      const protectedPath =
        pathname === routes.taskIndex || pathname.startsWith(routes.taskIndex + '/');
      showNotice(protectedPath ? 'Please log in to view your tasks.' : 'Page not found.');
    }
    navigate(guestPath, {replace: true});
  }, [user, pathname, guestPath, navigate, pending, notice, showNotice]);

  return (
    <>
      <Helmet title={(user ? 'Tasks' : register ? 'Register' : 'Log in') + ' - Zentask'} />
      {notice && (
        <Box pt="5">
          <Feedback status="info" message={notice} onDismiss={() => showNotice('')} />
        </Box>
      )}
      {user ? (
        <ApiProvider key={user.id} onExpired={expire}>
          <TaskPages user={user} />
        </ApiProvider>
      ) : (
        <AuthPage key={guestPath} register={register} />
      )}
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
        <BrowserRouter future={{v7_startTransition: true, v7_relativeSplatPath: true}}>
          <Pages />
        </BrowserRouter>
      </AuthProvider>
    </Box>
  );
}
