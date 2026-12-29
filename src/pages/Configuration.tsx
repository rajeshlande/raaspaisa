import { useCategories } from '../hooks/data';
import { Card, Page } from '../components/ui';

export function Configuration() {
  const categories = useCategories();
  const income = categories.data?.filter((c) => c.kind === 'income') ?? [];
  const expense = categories.data?.filter((c) => c.kind === 'expense') ?? [];
  return (
    <Page title="Configuration">
      <p className="text-sm text-gray-700">Default categories are set up for you when you sign up. Custom category editing comes next.</p>
      <Card>
        <h2 className="mb-2 font-medium">Income categories</h2>
        <p className="text-sm text-gray-700">{income.map((c) => c.name).join(', ') || 'None'}</p>
      </Card>
      <Card>
        <h2 className="mb-2 font-medium">Expense categories</h2>
        <p className="text-sm text-gray-700">{expense.map((c) => c.name).join(', ') || 'None'}</p>
      </Card>
    </Page>
  );
}
