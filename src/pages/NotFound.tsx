import { Link } from 'react-router';
import { Card } from '../components/ui';

export function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <Card className="max-w-sm space-y-3 text-center">
        <p className="text-sm text-gray-600">404</p>
        <h1 className="text-xl font-semibold">Page not found</h1>
        <Link to="/" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-gray-900 px-4 text-sm font-medium text-white">Go to dashboard</Link>
      </Card>
    </main>
  );
}
