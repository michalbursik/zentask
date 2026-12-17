import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {Feedback, Loading} from '../components/Controls';
import {ApiError, errorMessage} from '../api/http';
import {authenticate, getSession, logout, User} from './api';

type Credentials = {email: string; password: string};
type Registration = Credentials & {first_name: string; last_name: string};
type AuthAction = 'login' | 'register';

type Auth = {
  user: User | null;
  notice: string;
  showNotice: (message: string) => void;
  pending: AuthAction | null;
  signIn: (credentials: Credentials) => Promise<void>;
  register: (data: Registration) => Promise<void>;
  signOut: () => Promise<void>;
  expire: () => void;
};

const AuthContext = createContext<Auth | null>(null);
const expired = 'Your session has expired. Please log in again.';

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('Missing AuthProvider');
  return auth;
}

export function AuthProvider({children}: {children: ReactNode}) {
  const [user, setUser] = useState<User | null>();
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState<AuthAction | null>(null);
  const generation = useRef(0);

  const refresh = useCallback(
    async (message = '') => {
      const current = ++generation.current;
      try {
        const session = await getSession();
        if (current !== generation.current) return;
        if (message) setNotice(session.user ? message : expired);
        else if (user && !session.user) setNotice(expired);
        else if (session.user?.id !== user?.id) setNotice('');
        setUser(session.user);
        setFailure('');
      } catch (error) {
        if (current === generation.current) setFailure(errorMessage(error));
      }
    },
    [user]
  );

  useEffect(() => {
    if (pending) return;
    let active = true;
    if (user === undefined) {
      // Skip the discarded mount in StrictMode before opening a server session.
      queueMicrotask(() => {
        if (active) void refresh();
      });
    }
    function checkSession() {
      if (!document.hidden) void refresh();
    }
    document.addEventListener('visibilitychange', checkSession);
    return () => {
      document.removeEventListener('visibilitychange', checkSession);
      active = false;
    };
  }, [refresh, user, pending]);

  const changeUser = useCallback((next: User | null, message = '') => {
    generation.current++;
    setUser(next);
    setNotice(message);
    setFailure('');
  }, []);
  const expire = useCallback(() => changeUser(null, expired), [changeUser]);

  async function signOut() {
    try {
      await logout();
    } catch (error) {
      if (!(error instanceof ApiError) || error.status === 419) {
        // A lost response or stale CSRF token can mean the session already ended.
        const session = await getSession();
        if (session.user !== null) throw error;
      } else if (error.status !== 401) {
        throw error;
      }
    }
    changeUser(null, 'You have been logged out.');
  }

  async function submit(action: AuthAction, data: Credentials | Registration) {
    generation.current++;
    setPending(action);
    setFailure('');
    setNotice('');
    try {
      const {user} = await authenticate(action, data);
      changeUser(
        user,
        action === 'register'
          ? 'Email verification has been skipped for this demo. You’ve been signed in automatically.'
          : ''
      );
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 409) throw error;
      await refresh('You were already signed in.');
    } finally {
      setPending(null);
    }
  }

  const feedback = failure && <Feedback message={failure} retry={() => refresh()} />;
  if (user === undefined) return feedback || <Loading />;

  return (
    <AuthContext.Provider
      value={{
        user,
        notice,
        showNotice: setNotice,
        pending,
        signIn: (credentials) => submit('login', credentials),
        register: (data) => submit('register', data),
        signOut,
        expire,
      }}
    >
      {feedback}
      <div hidden={!!user && !!failure}>{children}</div>
    </AuthContext.Provider>
  );
}
