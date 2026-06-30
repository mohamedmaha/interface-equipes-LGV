import { RouterProvider } from 'react-router-dom';
import { Providers } from './providers';
import { router } from './router';
import { ToastHost } from '@/components/ui';

export function App() {
  return (
    <Providers>
      <RouterProvider router={router} />
      <ToastHost />
    </Providers>
  );
}
