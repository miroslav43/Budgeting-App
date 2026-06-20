/**
 * Frontend types mirroring the backend Pydantic schemas.
 * Keep these in sync with the FastAPI response models.
 */

// ---------------------------------------------------------------------------
// Common primitives
// ---------------------------------------------------------------------------

export type UUID = string;
export type ISODate = string; // "2026-05-04"
export type ISODateTime = string; // "2026-05-04T12:00:00Z"
export type Currency = 'RON' | 'EUR' | 'USD' | string;

export type Locale = 'ro' | 'en';

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

export interface Profile {
  id: UUID;
  email: string;
  fullName: string | null;
  preferredLanguage: Locale;
  defaultCurrency: Currency;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface UpdateProfilePayload {
  fullName?: string;
  preferredLanguage?: Locale;
  defaultCurrency?: Currency;
}

// ---------------------------------------------------------------------------
// Statements
// ---------------------------------------------------------------------------

export type StatementStatus =
  | 'uploaded'
  | 'processing'
  | 'processed'
  | 'failed'
  | 'requires_ocr';

export type ProcessingPhase =
  | 'downloading'
  | 'extracting_text'
  | 'ai_extracting'
  | 'persisting'
  | 'categorizing';

export interface Statement {
  id: UUID;
  userId: UUID;
  originalFilename: string;
  fileSizeBytes: number | null;
  storagePath: string;
  status: StatementStatus;
  processingPhase: ProcessingPhase | null;
  errorMessage: string | null;
  uploadedAt: ISODateTime;
  processedAt: ISODateTime | null;
  bankName: string | null;
  periodStart: ISODate | null;
  periodEnd: ISODate | null;
}

export interface CreateStatementResponse {
  statement: Statement;
  uploadUrl: string;
}

/** GET /statements — paginated list (matches backend `StatementListResponse`). */
export interface StatementListResponse {
  items: Statement[];
  total: number;
  page: number;
  pageSize: number;
}

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: UUID;
  userId: UUID;
  statementId: UUID | null;
  date: ISODate;
  description: string;
  merchantName: string | null;
  amount: number; // positive = inflow, negative = outflow (or use `type`)
  currency: Currency;
  type: TransactionType;
  category: string | null; // canonical English name
  subcategory: string | null; // canonical English subcategory within `category`
  confidenceScore: number | null; // 0..1 from categorizer
  ignored: boolean;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface UpdateTransactionPayload {
  category?: string;
  subcategory?: string;
  ignored?: boolean;
}

export interface TransactionFilters {
  month?: string; // "2026-05"
  category?: string;
  type?: TransactionType;
  search?: string;
  ignored?: boolean;
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export interface Category {
  id: UUID;
  name: string; // canonical English
  slug: string;
  icon: string | null;
  color: string | null;
  parentId: UUID | null;
  isSystem: boolean;
}

// ---------------------------------------------------------------------------
// Budgets
// ---------------------------------------------------------------------------

export interface Budget {
  id: UUID;
  userId: UUID;
  category: string; // canonical name
  monthlyLimit: number;
  currency: Currency;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface CreateBudgetPayload {
  category: string;
  monthlyLimit: number;
  currency: Currency;
}

export interface UpdateBudgetPayload {
  monthlyLimit?: number;
  currency?: Currency;
}

// ---------------------------------------------------------------------------
// Goals
// ---------------------------------------------------------------------------

export interface Goal {
  id: UUID;
  userId: UUID;
  title: string;
  description: string | null;
  targetAmount: number;
  currentAmount: number;
  currency: Currency;
  deadline: ISODate | null;
  achievedAt: ISODateTime | null;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface CreateGoalPayload {
  title: string;
  description?: string;
  targetAmount: number;
  currentAmount?: number;
  currency: Currency;
  deadline?: ISODate;
}

export interface UpdateGoalPayload {
  title?: string;
  description?: string | null;
  targetAmount?: number;
  currentAmount?: number;
  deadline?: ISODate | null;
}

// ---------------------------------------------------------------------------
// Insights
// ---------------------------------------------------------------------------

export type InsightSeverity = 'info' | 'warning' | 'critical';

export type InsightType =
  | 'forecast'
  | 'alert'
  | 'recommendation'
  | 'report'
  | 'spending_pattern'
  | 'anomaly'
  | 'goal_progress';

export interface Insight {
  id: UUID;
  userId: UUID;
  type: InsightType;
  severity: InsightSeverity;
  title: string;
  content: string;
  metadataJson: Record<string, unknown>;
  dismissedAt: ISODateTime | null;
  createdAt: ISODateTime;
}

/** GET /insights — paginated (matches backend `InsightListResponse`). */
export interface InsightListResponse {
  items: Insight[];
  total: number;
  page: number;
  pageSize: number;
}

// ---------------------------------------------------------------------------
// Dashboard + Reports
// ---------------------------------------------------------------------------

export interface DashboardSummary {
  month: string;
  totalIncome: number;
  totalExpenses: number;
  net: number;
  savingsRate: number;
  transactionCount: number;
  deltaIncomePct: number | null;
  deltaExpensesPct: number | null;
}

export interface CategoryAggregate {
  category: string;
  amount: number;
  percentage: number;
}

export interface MonthlyTrendPoint {
  month: string; // YYYY-MM
  income: number;
  expenses: number;
}

export interface DashboardCharts {
  month: string;
  byCategory: CategoryAggregate[];
  monthlyTrend: MonthlyTrendPoint[];
}

export interface TopExpenseItem {
  id: string | null;
  date: ISODate;
  amount: number;
  category: string;
  merchantName: string | null;
  description: string | null;
}

export interface TopExpensesResponse {
  items: TopExpenseItem[];
}

export interface MonthlyReport {
  month: string; // "2026-05"
  totalIncome: number;
  totalExpenses: number;
  net: number;
  savingsRate: number;
  transactionCount: number;
  byCategory: CategoryAggregate[];
  topExpenses: TopExpenseItem[];
  deltaIncomePct: number | null;
  deltaExpensesPct: number | null;
  narrative: string;
  highlights: string[];
  recommendations: string[];
}

export interface YearlyReport {
  year: number;
  totalIncome: number;
  totalExpenses: number;
  net: number;
  savingsRate: number;
  byCategory: CategoryAggregate[];
  monthlyTrend: MonthlyTrendPoint[];
  topExpenses: TopExpenseItem[];
}

// ---------------------------------------------------------------------------
// Analytics (period-aware statistics)
// ---------------------------------------------------------------------------

export interface SubcategoryAggregate {
  category: string;
  subcategory: string;
  amount: number;
  percentage: number;
}

export interface MerchantAggregate {
  merchantName: string;
  amount: number;
  count: number;
}

export interface AnalyticsPeriod {
  start: ISODate;
  end: ISODate;
  label: string; // "3m" | "6m" | "12m" | "custom"
  months: number;
}

export interface AnalyticsOverview {
  period: AnalyticsPeriod;
  totalIncome: number;
  totalExpenses: number;
  net: number;
  savingsRate: number;
  transactionCount: number;
  avgMonthlyIncome: number;
  avgMonthlyExpenses: number;
  monthlyTrend: MonthlyTrendPoint[];
  expenseByCategory: CategoryAggregate[];
  incomeByCategory: CategoryAggregate[];
  expenseBySubcategory: SubcategoryAggregate[];
  topMerchants: MerchantAggregate[];
}

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorBody {
  detail: string | Array<{loc: string[]; msg: string; type: string}>;
}
