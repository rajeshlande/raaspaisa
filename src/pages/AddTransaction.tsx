import { Navigate, useNavigate } from "react-router";
import { ChevronLeft } from "lucide-react";
import { useAccounts } from "@/hooks/data";
import { Button, LoadingBlock } from "@/components/ui";
import { TransactionForm } from "@/pages/Transactions";

/**
 * Full-screen Add Transaction. The mobile Add button opens this page
 * instead of a sheet, so the form has room on small screens.
 */
export function AddTransaction() {
  const accounts = useAccounts();
  const navigate = useNavigate();

  if (accounts.isLoading) return <LoadingBlock label="Loading accounts" />;
  // A transaction needs an account. Send the user to create one first.
  if ((accounts.data ?? []).length === 0) return <Navigate to="/accounts" replace />;

  return (
    <div className="flex flex-col gap-lg">
      <header className="flex items-center gap-sm">
        <Button variant="ghost" size="icon" aria-label="Back" onClick={() => navigate(-1)}>
          <ChevronLeft size={20} aria-hidden="true" />
        </Button>
        <h1>Add transaction</h1>
      </header>
      <TransactionForm
        initial={null}
        accounts={accounts.data ?? []}
        onDone={() => navigate("/transactions", { replace: true })}
      />
    </div>
  );
}
