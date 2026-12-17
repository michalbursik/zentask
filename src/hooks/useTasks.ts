import {useCallback, useEffect, useRef, useState} from 'react';
import {useLocation, useParams} from 'react-router-dom';
import {ApiError, errorMessage} from '../api/http';
import {useApi, useAfterWrites} from '../api/ApiProvider';
import {routes, useTaskNavigation} from '../routes';
import type {Task, TaskActions} from '../tasks';
import {useActive} from './useActive';

export function useTaskList() {
  const {tasks} = useApi();
  return useTasks(tasks.list, false);
}

export function useTask() {
  const {tasks} = useApi();
  const {id} = useParams();
  const read = useCallback(() => tasks.get(id!), [tasks, id]);
  return useTasks(read, true);
}

function useTasks<T>(read: () => Promise<T>, detail: boolean) {
  const {tasks} = useApi();
  const isActive = useActive();
  const {toTaskIndex, handleMissingTask} = useTaskNavigation();
  const {state, pathname} = useLocation();
  const [afterSave] = useState(state?.saved === true);
  const [notice, setNotice] = useState<string>(state?.message ?? '');
  const [data, setData] = useState<T>();
  const [failure, setFailure] = useState('');
  const [pending, setPending] = useState<TaskActions['pending']>({});
  const latest = useRef(0);
  // A newer refresh supersedes older reads and takes over their pending tasks.
  const awaitingRefresh = useRef(new Set<number>());

  function release(ids: number[]) {
    setPending((previous) => {
      const next = {...previous};
      for (const id of ids) delete next[id];
      return next;
    });
  }

  const load = useCallback(
    async (saved = false, taskId?: number) => {
      if (taskId !== undefined) awaitingRefresh.current.add(taskId);
      const current = ++latest.current;
      try {
        const result = await read();
        if (!isActive() || current !== latest.current) return;
        setData(result);
        setFailure('');
      } catch (error) {
        if (!isActive() || current !== latest.current || (detail && handleMissingTask(error)))
          return;
        setFailure(
          saved ? 'The change was saved, but we couldn’t refresh your tasks.' : errorMessage(error)
        );
      }
      if (awaitingRefresh.current.size) {
        release([...awaitingRefresh.current]);
        awaitingRefresh.current.clear();
      }
    },
    [isActive, detail, read, handleMissingTask]
  );

  // Clear one-time feedback so Back and reload do not replay it.
  useEffect(() => {
    if (pathname === routes.taskIndex && state) toTaskIndex({replace: true});
  }, [pathname, state, toTaskIndex]);

  const initialLoad = useCallback((saved: boolean) => load(saved || afterSave), [load, afterSave]);
  useAfterWrites(setNotice, initialLoad);

  async function mutate(task: Task, action: 'delete' | 'status') {
    if (pending[task.id]) return;
    setPending((previous) => ({...previous, [task.id]: action}));
    setNotice('');
    try {
      if (action === 'delete') await tasks.remove(task.id);
      else await tasks.setStatus(task.id, !task.done);
      if (!isActive()) return;
      if (detail && action === 'delete') toTaskIndex({state: {saved: true}});
      else await load(true, task.id);
    } catch (error) {
      if (!isActive() || (detail && handleMissingTask(error))) return;
      if (error instanceof ApiError && error.status === 404) {
        setNotice(error.message);
        await load(false, task.id);
      } else {
        setNotice(errorMessage(error));
        release([task.id]);
      }
    }
  }

  function retry() {
    setFailure('');
    setData(undefined);
    void load();
  }

  const actions: TaskActions = {
    pending,
    onToggle: (task) => void mutate(task, 'status'),
    onDelete: (task) => void mutate(task, 'delete'),
  };

  return {data, actions, feedback: {loading: data === undefined, failure, notice, retry}};
}
