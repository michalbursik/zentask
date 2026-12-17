import {createContext, ReactNode, useContext, useEffect, useState} from 'react';
import {useActive} from '../hooks/useActive';
import {createClient} from './client';
import {createTaskApi} from './tasks';

function createApi(onExpired: () => void, isActive: () => boolean) {
  const client = createClient(onExpired, isActive);
  return {tasks: createTaskApi(client), waitForWrites: client.waitForWrites};
}

const ApiContext = createContext<ReturnType<typeof createApi> | null>(null);

export function ApiProvider({children, onExpired}: {children: ReactNode; onExpired: () => void}) {
  const isActive = useActive();
  const [api] = useState(() => createApi(onExpired, isActive));

  return <ApiContext.Provider value={api}>{children}</ApiContext.Provider>;
}

export function useApi() {
  const api = useContext(ApiContext);
  if (!api) throw new Error('Missing ApiProvider');
  return api;
}

export function useAfterWrites(
  reportError: (message: string) => void,
  load?: (saved: boolean) => void
) {
  const {waitForWrites} = useApi();

  useEffect(() => {
    let cancelled = false;
    void waitForWrites().then(({saved, failure}) => {
      if (cancelled) return;
      if (failure) reportError(failure);
      load?.(saved);
    });
    return () => {
      cancelled = true;
    };
  }, [waitForWrites, reportError, load]);
}
