import { useLocation, useNavigate } from "react-router-dom";
import { toTelegramAppUrl } from "../utils/botLink";

export default function BotLink({ botUrl, className, children }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const appUrl = toTelegramAppUrl(botUrl);

  const handleClick = (event) => {
    if (!appUrl || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (pathname !== "/login") navigate("/login");
    window.location.assign(appUrl);
  };

  return (
    <a href={appUrl || botUrl} onClick={handleClick} className={className}>
      {children}
    </a>
  );
}
