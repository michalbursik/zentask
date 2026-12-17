import type {ReactNode} from 'react';
import {Card, Feedback, Loading} from '../components/Controls';

type PageProps = {
  children: ReactNode;
  loading?: boolean;
  notice?: string;
  failure?: string;
  retry?: () => void;
};

export function PageLayout({children, loading, notice, failure, retry}: PageProps) {
  if (failure) return <Feedback message={failure} retry={retry} />;

  return (
    <>
      {notice && <Feedback message={notice} />}
      {loading ? <Loading /> : <Card>{children}</Card>}
    </>
  );
}
