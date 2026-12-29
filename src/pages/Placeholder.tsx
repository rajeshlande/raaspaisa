import { Card, Page } from '../components/ui';

export function Placeholder({ title, note }: { title: string; note: string }) {
  return (
    <Page title={title}>
      <Card><p className="text-sm text-gray-700">{note}</p></Card>
    </Page>
  );
}
