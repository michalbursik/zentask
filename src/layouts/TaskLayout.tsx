import {Navigate, Outlet, useLocation, useParams} from 'react-router-dom';
import type {User} from '../auth/api';
import {Header} from '../components/Header';
import {routes} from '../routes';

export function TaskLayout({user}: {user: User}) {
  const {pathname} = useLocation();
  const {id} = useParams();

  if (id && !/^[1-9]\d*$/.test(id))
    return <Navigate to={routes.taskIndex} replace state={{message: 'Task not found.'}} />;

  return (
    <>
      <Header user={user} />
      <Outlet key={pathname} />
    </>
  );
}
