import {ApiError} from './api/http';
import {useCallback} from 'react';
import {NavigateOptions, useNavigate} from 'react-router-dom';

// Browser URLs are independent of the REST endpoints documented in OpenAPI.
export const routes = {
  login: '/login',
  register: '/register',
  taskIndex: '/tasks',
  taskCreate: '/tasks/new',
  taskDetail: (id: number | ':id') => `/tasks/${id}`,
  taskEdit: (id: number | ':id') => `/tasks/${id}/edit`,
};

export function useTaskNavigation() {
  const navigate = useNavigate();
  const toTaskIndex = useCallback(
    (options?: NavigateOptions) => navigate(routes.taskIndex, options),
    [navigate]
  );
  const toTaskEdit = (id: number) => navigate(routes.taskEdit(id));

  const handleMissingTask = useCallback(
    (error: unknown) => {
      if (!(error instanceof ApiError) || error.status !== 404) return false;
      toTaskIndex({replace: true, state: {message: error.message}});
      return true;
    },
    [toTaskIndex]
  );

  return {toTaskIndex, toTaskEdit, handleMissingTask};
}
