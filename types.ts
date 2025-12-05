
export type ViewState = 'dashboard' | 'mediators' | 'daily' | 'budget' | 'settings';

export interface User {
  username: string;
  role: 'admin' | 'manager'; // admin = playboy, manager = espanha
  permissions: {
    canViewMediators: boolean;
    canAddUsers: boolean;
    canViewBudget: boolean;
    canSetGoals: boolean;
  };
}

export interface Mediator {
  id: string;
  name: string;
  cpf: string;
  photoUrl: string | null;
  docsUrl: string[]; // Stores Base64 strings of images
  address: {
    street: string;
    number: string;
    neighborhood: string;
    city: string;
    state: string;
    cep: string;
  };
  contacts: {
    father: string;
    mother: string;
  };
  entryDate: string;
  weeklyValue: number;
  status: 'paid' | 'pending' | 'late' | 'paused';
  lastPaymentDate?: string;
  dueAmount: number;
}

export interface BudgetCategory {
  id: string;
  name: string;
  percentage: number;
  value: number; // Calculated
}

export interface BudgetConfig {
  totalBudget: number;
  fixedExpenses: { id: string; name: string; value: number }[];
  categories: BudgetCategory[];
}

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  description: string;
  date: string;
}

export interface RecurringExpense {
  id: string;
  amount: number;
  description: string;
  dayOfWeek: string; // "Segunda-feira", "Terça-feira", etc.
}

export interface RecurringBillTemplate {
  id: string;
  description: string;
  amount: number;
  selectedDays: number[]; // 0 = Domingo, 1 = Segunda, etc.
}

export interface Bill {
  id: string;
  description: string;
  amount: number;
  paidAmount: number;
  dueDate: string; // ISO Date
  status: 'pending' | 'partial' | 'paid' | 'late';
  templateId?: string; // Links back to recurrence
}

export interface AppData {
  weeklyFee: number;
}
