import Link from "next/link";

import type {
  Expense,
  Payment,
  Project,
  RecurringOccurrence,
  RecurringRule,
} from "@/data/repositories/types";
import { ExpenseList } from "@/features/expenses/components/expense-list";
import { MovementList } from "@/features/payments/components/movement-list";
import { OccurrenceInbox } from "@/features/recurring/components/occurrence-inbox";
import { RecurringRuleList } from "@/features/recurring/components/recurring-rule-list";

type FinanceSection = "payments" | "expenses" | "recurrences";

interface FinanceWorkspaceProps {
  section: FinanceSection;
  movements: Payment[];
  expenses: Expense[];
  projects: Project[];
  rules: RecurringRule[];
  occurrences: RecurringOccurrence[];
  fxRates: Record<string, string>;
  baseCurrency: string;
  today: string;
}

const sections: { id: FinanceSection; label: string }[] = [
  { id: "payments", label: "Paiements" },
  { id: "expenses", label: "Dépenses" },
  { id: "recurrences", label: "Récurrences" },
];

export function FinanceWorkspace({
  section,
  movements,
  expenses,
  projects,
  rules,
  occurrences,
  fxRates,
  baseCurrency,
  today,
}: FinanceWorkspaceProps) {
  return (
    <div>
      <nav
        aria-label="Sections des finances"
        className="flex overflow-x-auto border-b border-border"
      >
        {sections.map((item) => (
          <Link
            key={item.id}
            href={`/finances?section=${item.id}`}
            aria-current={section === item.id ? "page" : undefined}
            className={`min-h-11 whitespace-nowrap border-b-2 px-4 py-3 text-sm ${
              section === item.id
                ? "border-accent font-medium text-foreground"
                : "border-transparent text-muted"
            }`}
          >
            {item.label}
            {item.id === "recurrences" &&
            occurrences.filter((item) => item.status === "pending").length ? (
              <span className="ml-2 rounded-sm bg-warning px-1.5 py-0.5 text-xs text-foreground">
                {occurrences.filter((item) => item.status === "pending").length}
              </span>
            ) : null}
          </Link>
        ))}
      </nav>
      <div className="mt-5">
        {section === "payments" ? (
          <MovementList
            initialMovements={movements}
            projects={projects}
            fxRates={fxRates}
            today={today}
          />
        ) : null}
        {section === "expenses" ? (
          <ExpenseList
            initialExpenses={expenses}
            projects={projects}
            fxRates={fxRates}
            baseCurrency={baseCurrency}
            today={today}
          />
        ) : null}
        {section === "recurrences" ? (
          <div className="grid gap-8">
            <OccurrenceInbox
              occurrences={occurrences}
              rules={rules}
              projects={projects}
              fxRates={fxRates}
            />
            <RecurringRuleList
              rules={rules}
              projects={projects}
              today={today}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
