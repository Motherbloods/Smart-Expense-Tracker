import { createUserChannel, EXPENSE_EVENT } from "../utils/realtime";
import {
  useCallback,
  useEffect,
  useState,
  lazy,
  Suspense,
  useMemo,
  useTransition,
  useRef,
} from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/sidebar/Sidebar";
import {
  createExpense, createExpenseBatch,
  deleteExpense,
  editExpense,
  getExpenses,
} from "../api/expenseService";
import {
  createIncome,
  deleteIncome,
  editIncome,
  getIncomes,
} from "../api/incomeService";
import { getUserData } from "../api/loginService";
import { toast } from "react-toastify";
import { apiCache } from "../utils/apiCache";
import useNavigation from "../hooks/useNavigation";
import MonthSummary from "../components/summary/MonthSummary";

const CategoryBreakdown = lazy(
  () => import("../components/categoryBreakdown/CategoryBreakdown"),
);
const Chart = lazy(() => import("../components/chart/Chart"));
const ExpenseForm = lazy(() =>
  import("../features/expenses/ExpenseForm").then((m) => ({
    default: m.default,
  })),
);

const BulkExpenseForm = lazy(() => import("../features/expenses/BulkExpenseForm"));
const ExpenseList = lazy(() => import("../features/expenses/ExpenseList"));
const IncomeForm = lazy(() => import("../features/income/IncomeForm"));
const IncomeList = lazy(() => import("../features/income/IncomeList"));
const BudgetModal = lazy(() => import("../components/budgetModal/BudgetModal"));

const FormSkeleton = () => (
  <div className="dash-card animate-pulse">
    <div className="h-5 bg-slate-200 rounded-lg w-1/3 mb-6"></div>
    <div className="space-y-3">
      <div className="h-11 bg-slate-200 rounded-xl"></div>
      <div className="h-11 bg-slate-200 rounded-xl"></div>
      <div className="h-11 bg-slate-200 rounded-xl"></div>
      <div className="h-11 bg-slate-100 rounded-xl w-1/2 mt-2"></div>
    </div>
  </div>
);

const ListSkeleton = () => (
  <div className="dash-card animate-pulse">
    <div className="h-5 bg-slate-200 rounded-lg w-1/4 mb-6"></div>
    <div className="space-y-3">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-16 bg-slate-100 rounded-xl"></div>
      ))}
    </div>
  </div>
);

const ChartSkeleton = () => (
  <div className="dash-card animate-pulse">
    <div className="h-5 bg-slate-200 rounded-lg w-1/3 mb-6"></div>
    <div className="h-64 bg-slate-100 rounded-xl"></div>
  </div>
);

const EmptyState = ({ icon, title, subtitle }) => (
  <div className="flex flex-col items-center justify-center py-12 text-center">
    <div className="w-12 h-12 mb-3 rounded-xl bg-[var(--brand-tint)] flex items-center justify-center">
      {icon}
    </div>
    <p className="text-sm font-semibold text-[var(--text-1)] mb-1">{title}</p>
    <p className="text-sm text-[var(--text-3)] max-w-xs">{subtitle}</p>
  </div>
);

const sortByDate = (items) =>
  [...items].sort(
    (a, b) =>
      new Date(b.date) - new Date(a.date) ||
      String(b._id).localeCompare(String(a._id)),
  );

function Dashboard() {
  const navigate = useNavigate();
  const [_, startTransition] = useTransition();

  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [monthlyBudget, setMonthlyBudget] = useState(0);
  const [originalMonthlyBudget, setOriginalMonthlyBudget] = useState(0);
  const [expenses, setExpenses] = useState([]);
  const [incomes, setIncomes] = useState([]);
  const [expenseEdit, setExpenseEdit] = useState(null);
  const [incomeEdit, setIncomeEdit] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExpense, setIsExpense] = useState(true);
  const [lastRefreshTime, setLastRefreshTime] = useState(Date.now());
  const [isDataReady, setIsDataReady] = useState(false);

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const telegramId = localStorage.getItem("telegramId");
  const { currentPage } = useNavigation();

  const filterDataByMonth = useCallback((data, month, year) => {
    return data.filter((item) => {
      const itemDate = new Date(item.date);
      return itemDate.getMonth() === month && itemDate.getFullYear() === year;
    });
  }, []);

  const filteredExpenses = useMemo(
    () => filterDataByMonth(expenses, selectedMonth, selectedYear),
    [expenses, selectedMonth, selectedYear, filterDataByMonth],
  );

  const filteredIncomes = useMemo(
    () => filterDataByMonth(incomes, selectedMonth, selectedYear),
    [incomes, selectedMonth, selectedYear, filterDataByMonth],
  );

  const totalExpenses = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0),
    [filteredExpenses],
  );

  const totalIncomes = useMemo(
    () => filteredIncomes.reduce((sum, i) => sum + Number(i.amount), 0),
    [filteredIncomes],
  );

  const monthNames = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 7 }, (_, i) => currentYear - 5 + i);

  const handlePageChange = useCallback(
    (pageId) => {
      switch (pageId) {
        case "dashboard":
          navigate("/");
          break;
        case "laporan":
          navigate("/laporan");
          break;
        case "aktivitas":
          navigate("/aktivitas-pengguna");
          break;
        case "admin-laporan":
          navigate("/admin-laporan");
          break;
        default:
          navigate("/");
      }
    },
    [navigate],
  );

  const handleMonthChange = (event) => {
    startTransition(() => setSelectedMonth(parseInt(event.target.value)));
  };

  const handleYearChange = (event) => {
    startTransition(() => setSelectedYear(parseInt(event.target.value)));
  };

  const goToPreviousMonth = () => {
    startTransition(() => {
      if (selectedMonth === 0) {
        setSelectedMonth(11);
        setSelectedYear(selectedYear - 1);
      } else {
        setSelectedMonth(selectedMonth - 1);
      }
    });
  };

  const goToNextMonth = () => {
    startTransition(() => {
      if (selectedMonth === 11) {
        setSelectedMonth(0);
        setSelectedYear(selectedYear + 1);
      } else {
        setSelectedMonth(selectedMonth + 1);
      }
    });
  };

  const goToCurrentMonth = () => {
    startTransition(() => {
      const now = new Date();
      setSelectedMonth(now.getMonth());
      setSelectedYear(now.getFullYear());
    });
  };

  const [listVersion, setListVersion] = useState(0);

  const revealItem = (item) => {
    const itemDate = new Date(item.date);
    setSelectedMonth(itemDate.getMonth());
    setSelectedYear(itemDate.getFullYear());
    setListVersion((version) => version + 1);
  };

  const getErrorMessage = (error, fallback) =>
    error.response?.data?.message || fallback;

  const refreshIncomes = async () => {
    try {
      apiCache.invalidate(`incomes_${telegramId}`);
      const incomeResponse = await getIncomes();
      setIncomes(incomeResponse.data.data);
    } catch (error) {
      console.error("Error refreshing incomes:", error);
    }
  };

  const onAddExpense = async (newExpense) => {
    try {
      setIsLoading(true);
      const response = await createExpense(newExpense);
      const created = response.data?.data;
      if (!created) throw new Error("No data returned from server");
      setExpenses((prev) =>
        sortByDate([created, ...prev.filter((item) => item._id !== created._id)]),
      );
      revealItem(created);
      await refreshIncomes();
    } catch (error) {
      toast.error(getErrorMessage(error, "Gagal menambahkan pengeluaran"));
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateExpense = async (updatedExpense) => {
    try {
      setIsLoading(true);
      const { id, ...expenseData } = updatedExpense;
      const response = await editExpense(expenseData, id);
      const updated = response.data?.data;
      if (!updated) throw new Error("No data returned from server");
      setExpenses((prev) =>
        sortByDate(prev.map((expense) => (expense._id === id ? updated : expense))),
      );
      revealItem(updated);
      await refreshIncomes();
    } catch (error) {
      toast.error(getErrorMessage(error, "Gagal memperbarui pengeluaran"));
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const onDeleteExpense = async (id) => {
    try {
      setIsLoading(true);
      const response = await deleteExpense(id);
      if (!response.data?.success) throw new Error("Delete rejected");
      setExpenses((prev) => prev.filter((expense) => expense._id !== id));
      setExpenseEdit((current) => (current?._id === id ? null : current));
      await refreshIncomes();
      toast.success("Pengeluaran berhasil dihapus");
    } catch (error) {
      toast.error(getErrorMessage(error, "Gagal menghapus pengeluaran"));
    } finally {
      setIsLoading(false);
    }
  };

  const formRef = useRef(null);

  const showForm = () =>
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const [isBulk, setIsBulk] = useState(false);

  const onAddExpenses = async (batch) => {
    try {
      setIsLoading(true);
      const response = await createExpenseBatch(batch);
      const created = response.data?.data;
      if (!created?.length) throw new Error("No data returned from server");
      const ids = new Set(created.map((item) => item._id));
      setExpenses((prev) => sortByDate([...created, ...prev.filter((item) => !ids.has(item._id))]));
      revealItem(created[0]);
      await refreshIncomes();
    } catch (error) {
      toast.error(getErrorMessage(error, "Gagal menyimpan. Cek daftar sebelum mencoba lagi."));
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("catat") && !sessionStorage.getItem("catat")) return undefined;
    handleToggleToExpense();
    setIsBulk(false);
    let tries = 0;
    const timer = setInterval(() => {
      const input = document.getElementById("expense-name");
      tries += 1;
      if ((!input || input.disabled) && tries < 50) return;
      clearInterval(timer);
      sessionStorage.removeItem("catat");
      url.searchParams.delete("catat");
      window.history.replaceState(window.history.state, "", url);
      formRef.current?.scrollIntoView({ block: "start" });
      input?.focus({ preventScroll: true });
    }, 100);
    return () => clearInterval(timer);
  }, []);

  const handleEditExpense = (expense) => {
    setIsBulk(false);
    setExpenseEdit(expense);
    showForm();
  };

  const onAddIncome = async (newIncome) => {
    try {
      setIsLoading(true);
      const response = await createIncome(newIncome, telegramId);
      const created = response?.data;
      if (!created) throw new Error("No data returned from server");
      setIncomes((prev) =>
        sortByDate([created, ...prev.filter((item) => item._id !== created._id)]),
      );
      revealItem(created);
    } catch (error) {
      toast.error(getErrorMessage(error, "Gagal menambahkan pemasukan"));
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateIncome = async (updatedIncome) => {
    try {
      setIsLoading(true);
      const { id, ...incomeData } = updatedIncome;
      const response = await editIncome(id, incomeData, telegramId);
      const updated = response?.data?.data;
      if (!updated) throw new Error("No data returned from server");
      setIncomes((prev) =>
        sortByDate(prev.map((income) => (income._id === id ? updated : income))),
      );
      revealItem(updated);
      toast.success("Pemasukan berhasil diperbarui");
    } catch (error) {
      toast.error(getErrorMessage(error, "Gagal memperbarui pemasukan"));
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const onDeleteIncome = async (id) => {
    try {
      setIsLoading(true);
      const response = await deleteIncome(id, telegramId);
      if (!response.data?.success) throw new Error("Delete rejected");
      setIncomes((prev) => prev.filter((income) => income._id !== id));
      setIncomeEdit((current) => (current?._id === id ? null : current));
      toast.success("Pemasukan berhasil dihapus");
    } catch (error) {
      toast.error(getErrorMessage(error, "Gagal menghapus pemasukan. Silakan coba lagi."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditIncome = (income) => {
    setIncomeEdit(income);
    showForm();
  };

  const handleToggleToExpense = () => {
    startTransition(() => {
      setIsExpense(true);
      setExpenseEdit(null);
      setIncomeEdit(null);
    });
  };

  const handleToggleToIncome = () => {
    startTransition(() => {
      setIsExpense(false);
      setExpenseEdit(null);
      setIncomeEdit(null);
    });
  };

  const fetchAllData = useCallback(async () => {
    try {
      const [userResponse, expenseResponse, incomeResponse] = await Promise.all(
        [getUserData(telegramId), getExpenses(), getIncomes()],
      );
      setMonthlyBudget(userResponse.data.data.budgetMontly);
      setExpenses(expenseResponse.data.data);
      setIncomes(incomeResponse.data.data);
      setIsDataReady(true);
      setLastRefreshTime(Date.now());
    } catch (error) {
      console.error("Error fetching data:", error);
      setIsDataReady(true);
    }
  }, [telegramId]);

  const refreshAllData = useCallback(async () => {
    try {
      const [expenseResponse, incomeResponse] = await Promise.all([
        getExpenses(),
        getIncomes(),
      ]);
      setExpenses(expenseResponse.data.data);
      setIncomes(incomeResponse.data.data);
      setLastRefreshTime(Date.now());
    } catch (error) {
      console.error("Error refreshing data:", error);
    }
  }, [telegramId]);

  useEffect(() => {
    if (telegramId && !isDataReady) {
      const timeoutId = setTimeout(() => fetchAllData(), 50);
      return () => clearTimeout(timeoutId);
    }
  }, [telegramId, isDataReady, fetchAllData]);

  // Refresh on visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        const timeSinceLastRefresh = Date.now() - lastRefreshTime;
        if (timeSinceLastRefresh > 10 * 1000) {
          apiCache.invalidate(`expenses_${telegramId}`);
          apiCache.invalidate(`incomes_${telegramId}`);
          refreshAllData();
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [lastRefreshTime, refreshAllData, telegramId]);

  useEffect(() => {
    if (!telegramId) return undefined;
    const channel = createUserChannel(telegramId);
    let refreshTimer = null;
    channel.bind("data-changed", () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        apiCache.invalidate(`expenses_${telegramId}`);
        apiCache.invalidate(`incomes_${telegramId}`);
        refreshAllData();
      }, 500);
    });
    channel.bind(EXPENSE_EVENT, (data) => {
      if (data && data.expense && data.telegramId === telegramId) {
        const newExpense = {
          _id: data.expense._id || `temp-${Date.now()}`,
          name: data.expense.name,
          amount: data.expense.amount,
          category: data.expense.category,
          date: data.expense.date,
          telegramId: data.telegramId,
        };
        setExpenses((prev) => {
          const exists = prev.some((exp) => exp._id === newExpense._id);
          if (!exists) {
            apiCache.invalidate(`expenses_${telegramId}`);
            return [newExpense, ...prev];
          }
          return prev;
        });
      }
    });
    const onIncome = (data) => {
      if (data && data.income && data.telegramId === telegramId) {
        const newIncome = {
          _id: data.income._id || `temp-${Date.now()}`,
          name: data.income.name,
          amount: data.income.amount,
          source: data.income.source,
          notes: data.income.notes,
          date: data.income.date,
          telegramId: data.telegramId,
        };
        setIncomes((prev) => {
          const exists = prev.some((inc) => inc._id === newIncome._id);
          if (!exists) {
            apiCache.invalidate(`incomes_${telegramId}`);
            return [newIncome, ...prev];
          }
          return prev;
        });
      }
    };
    channel.bind("income-added", onIncome);
    channel.bind("new-income", onIncome);
    return () => {
      channel.unbind_all();
      clearTimeout(refreshTimer);
      channel.unsubscribe();
    };
  }, [telegramId, refreshAllData]);

  useEffect(() => {
    if (!isExpense) refreshAllData();
  }, [isExpense, refreshAllData]);

  return (
    <>
      <div
        className="flex"
        style={{ background: "#f8fafc", minHeight: "100vh" }}
      >
        <Sidebar
          currentPage={currentPage}
          onPageChange={handlePageChange}
        />

        <main className="app-main">
          <div className="app-content">
            <div className="page-header">
              <div>
                <h1 className="page-title">Dashboard Keuangan</h1>
                <p className="page-subtitle">
                  Ringkasan pemasukan dan pengeluaran {monthNames[selectedMonth]}{" "}
                  {selectedYear}
                </p>
              </div>
            </div>

            <div className="page-toolbar">
              <div className="period-switch">
                <button
                  aria-label="goToPreviousMonth"
                  onClick={goToPreviousMonth}
                  className="dash-btn-ghost"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </button>
                <select
                  aria-label="Pilih Bulan"
                  value={selectedMonth}
                  onChange={handleMonthChange}
                  className="dash-select"
                >
                  {monthNames.map((m, i) => (
                    <option key={i} value={i}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Pilih Tahun"
                  value={selectedYear}
                  onChange={handleYearChange}
                  className="dash-select"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <button
                  aria-label="goToNextMonth"
                  onClick={goToNextMonth}
                  className="dash-btn-ghost"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </button>
              </div>

              <div className="period-filters">
                <button onClick={goToCurrentMonth} className="dash-btn-secondary">
                  Bulan Ini
                </button>
              </div>
            </div>

            {!isDataReady ? (
              <div className="summary h-40 animate-pulse" />
            ) : (
              <MonthSummary
                income={totalIncomes}
                expense={totalExpenses}
                budget={monthlyBudget}
                onEditBudget={() => {
                  setOriginalMonthlyBudget(monthlyBudget);
                  setShowBudgetModal(true);
                }}
              />
            )}

            <div style={{ display: "flex", marginBottom: "1.5rem" }}>
              <div className="toggle-pill">
                <button
                  onClick={handleToggleToExpense}
                  className={isExpense ? "active-expense" : "inactive"}
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 19V5m-7 7 7-7 7 7" />
                  </svg>
                  Pengeluaran
                </button>
                <button
                  onClick={handleToggleToIncome}
                  className={!isExpense ? "active-income" : "inactive"}
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 5v14m7-7-7 7-7-7" />
                  </svg>
                  Pemasukan
                </button>
              </div>
            </div>

            <div className="dash-fluid">
              <div className="dash-work">
              <div ref={formRef} className="work-col">
                <Suspense fallback={<FormSkeleton />}>
                  {isExpense && !expenseEdit && (
                    <div className="mb-3 flex gap-5 text-sm font-semibold" role="group" aria-label="Cara mengisi">
                      {[["Satu", false], ["Beberapa sekaligus", true]].map(([label, value]) => (
                        <button
                          key={label}
                          type="button"
                          aria-pressed={isBulk === value}
                          onClick={() => setIsBulk(value)}
                          className={`min-h-11 border-b-2 ${isBulk === value ? "border-[var(--brand)] text-[var(--brand)]" : "border-transparent text-slate-500"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                  {isExpense && isBulk && !expenseEdit ? (
                    <BulkExpenseForm
                      onAddExpenses={onAddExpenses}
                      expensesData={expenses}
                      incomesData={incomes}
                      isLoading={isLoading}
                    />
                  ) : isExpense ? (
                    <ExpenseForm
                      onAddExpense={onAddExpense}
                      expensesData={expenses}
                      incomesData={incomes}
                      onUpdateExpense={handleUpdateExpense}
                      expenseEdit={expenseEdit}
                      setExpenseEdit={setExpenseEdit}
                      isLoading={isLoading}
                    />
                  ) : (
                    <IncomeForm
                      onAddIncome={onAddIncome}
                      incomesData={incomes}
                      onUpdateIncome={handleUpdateIncome}
                      incomeEdit={incomeEdit}
                      setIncomeEdit={setIncomeEdit}
                      isLoading={isLoading}
                    />
                  )}
                </Suspense>
              </div>

              <div className="work-col">
                <Suspense fallback={<ListSkeleton />}>
                  {isExpense ? (
                    <ExpenseList
                      key={`${selectedYear}-${selectedMonth}-${listVersion}`}
                      expenses={filteredExpenses}
                      onDeleteExpense={onDeleteExpense}
                      handleEditExpense={handleEditExpense}
                    />
                  ) : (
                    <IncomeList
                      key={`${selectedYear}-${selectedMonth}-${listVersion}`}
                      incomes={filteredIncomes}
                      onDeleteIncome={onDeleteIncome}
                      handleEditIncome={handleEditIncome}
                    />
                  )}
                </Suspense>
              </div>

              </div>

              <div className="dash-insights">
                <Suspense fallback={<ChartSkeleton />}>
                  <div className="dash-card">
                    <div className="section-label">Grafik Transaksi</div>
                    <div
                      style={{
                        fontWeight: 700,
                        color: "var(--text-1)",
                        fontSize: ".95rem",
                        marginBottom: "1rem",
                      }}
                    >
                      Pemasukan &amp; Pengeluaran
                    </div>

                    {!isDataReady ? (
                      <div
                        style={{
                          height: 256,
                          background: "#f1f5f9",
                          borderRadius: 12,
                        }}
                        className="animate-pulse"
                      />
                    ) : filteredExpenses.length > 0 ||
                      filteredIncomes.length > 0 ? (
                      <Chart
                        expenses={filteredExpenses}
                        incomes={filteredIncomes}
                      />
                    ) : (
                      <EmptyState
                        icon={
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#0f766e"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M3 3v18h18" />
                            <path d="m19 9-5 5-4-4-3 3" />
                          </svg>
                        }
                        title="Belum Ada Data Transaksi"
                        subtitle="Tambahkan pemasukan atau pengeluaran untuk melihat grafik"
                      />
                    )}
                  </div>
                </Suspense>

                {isExpense && (
                  <Suspense fallback={<ChartSkeleton />}>
                    <div className="dash-card">
                      <div className="section-label">Breakdown</div>
                      <div
                        style={{
                          fontWeight: 700,
                          color: "var(--text-1)",
                          fontSize: ".95rem",
                          marginBottom: "1rem",
                        }}
                      >
                        Kategori Pengeluaran
                      </div>
                      {filteredExpenses.length > 0 ? (
                        <CategoryBreakdown expenses={filteredExpenses} />
                      ) : (
                        <EmptyState
                          icon={
                            <svg
                              width="24"
                              height="24"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#0f766e"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <rect x="2" y="3" width="6" height="6" rx="1" />
                              <rect x="16" y="3" width="6" height="6" rx="1" />
                              <rect x="2" y="15" width="6" height="6" rx="1" />
                              <rect x="16" y="15" width="6" height="6" rx="1" />
                            </svg>
                          }
                          title="Belum Ada Kategori"
                          subtitle="Kategori pengeluaran akan muncul setelah Anda menambahkan data"
                        />
                      )}
                    </div>
                  </Suspense>
                )}
              </div>
            </div>
          </div>
        </main>

        {showBudgetModal && (
          <Suspense
            fallback={
              <div
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "rgb(0 0 0 / .45)",
                  backdropFilter: "blur(4px)",
                  zIndex: 50,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <div
                  style={{
                    background: "#fff",
                    borderRadius: 20,
                    padding: 32,
                    width: 340,
                  }}
                  className="animate-pulse"
                >
                  <div
                    style={{
                      height: 28,
                      background: "#e2e8f0",
                      borderRadius: 8,
                      width: "60%",
                      marginBottom: 16,
                    }}
                  />
                  <div
                    style={{
                      height: 44,
                      background: "#f1f5f9",
                      borderRadius: 10,
                      marginBottom: 12,
                    }}
                  />
                  <div
                    style={{
                      height: 40,
                      background: "#f1f5f9",
                      borderRadius: 10,
                    }}
                  />
                </div>
              </div>
            }
          >
            <BudgetModal
              telegramId={telegramId}
              setShowBudgetModal={setShowBudgetModal}
              setMonthlyBudget={setMonthlyBudget}
              monthlyBudget={monthlyBudget}
              originalMonthlyBudget={originalMonthlyBudget}
            />
          </Suspense>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </>
  );
}

export default Dashboard;
