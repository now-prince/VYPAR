import { RouterProvider } from 'react-router-dom';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
import { ServicesProvider } from './ServicesContext';
import { router } from './router';

export function App() {
  return (
    <ErrorBoundary>
      <ServicesProvider>
        <RouterProvider router={router} />
      </ServicesProvider>
    </ErrorBoundary>
  );
}
