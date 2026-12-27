export const capitalizeWords = (value) =>
  value.replace(/(^|\s)(\p{Ll})/gu, (_, space, letter) => space + letter.toUpperCase());

export const toDateInput = (value = new Date()) => {
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

export const withTime = (day, base = new Date()) =>
  new Date(`${day}T${new Date(base).toTimeString().slice(0, 8)}`);

export const formatNumber = (value) => new Intl.NumberFormat("id-ID").format(value);
