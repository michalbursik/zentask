import {Navigate, Route, Routes} from 'react-router-dom';
import type {User} from '../auth/api';
import {TaskLayout} from '../layouts/TaskLayout';
import {routes} from '../routes';
import CreateTask from './tasks/Create';
import EditTask from './tasks/Edit';
import TaskIndex from './tasks/Index';
import ShowTask from './tasks/Show';

export function TaskPages({user}: {user: User}) {
  return (
    <Routes>
      <Route element={<TaskLayout user={user} />}>
        <Route path={routes.taskIndex} element={<TaskIndex user={user} />} />
        <Route path={routes.taskCreate} element={<CreateTask />} />
        <Route path={routes.taskDetail(':id')} element={<ShowTask />} />
        <Route path={routes.taskEdit(':id')} element={<EditTask />} />
      </Route>
      {['/', routes.login, routes.register].map((path) => (
        <Route key={path} path={path} element={<Navigate to={routes.taskIndex} replace />} />
      ))}
      <Route
        path="*"
        element={<Navigate to={routes.taskIndex} replace state={{message: 'Page not found.'}} />}
      />
    </Routes>
  );
}
