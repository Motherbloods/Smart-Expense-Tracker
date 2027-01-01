export const toTelegramAppUrl = (botLink, start = "login") => {
  const match = /^https?:\/\/(?:www\.)?(?:t\.me|telegram\.me)\/([A-Za-z0-9_]{5,32})\/?(?:[?#].*)?$/.exec(
    String(botLink || "").trim()
  );
  if (!match) return null;
  return `tg://resolve?domain=${match[1]}&start=${encodeURIComponent(start)}`;
};

export const toTelegramWebUrl = (botLink, start = "login") => {
  if (!toTelegramAppUrl(botLink, start)) return botLink;
  const url = new URL(botLink.trim());
  url.searchParams.set("start", start);
  return url.toString();
};
