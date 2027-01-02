export const lastByName = (expenses, name) => {
  const key = name.trim().toLowerCase();
  if (!key) return null;
  return expenses
    .filter((expense) => expense.name?.toLowerCase() === key)
    .reduce((latest, expense) => (!latest || new Date(expense.date) > new Date(latest.date) ? expense : latest), null);
};

export const fillFromHistory = (current, expenses) => {
  const match = lastByName(expenses, current.name);
  if (!match) return current;
  return {
    ...current,
    category: current.category || match.category || "",
    amount: current.amount || String(Math.round(match.amount)),
  };
};
