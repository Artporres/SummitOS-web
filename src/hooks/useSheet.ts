import { useLocation, useNavigate } from 'react-router-dom';

/** The open panel lives in the browser history, so the phone's back gesture closes it instead of leaving the screen. */
export function useSheet() {
  const navigate = useNavigate();
  const { pathname, search, state } = useLocation();
  return {
    openSheet: (state as { sheet?: string } | null)?.sheet ?? null,
    open: (sheet: string) => navigate(pathname + search, { state: { sheet } }),
    close: () => navigate(-1),
  };
}
