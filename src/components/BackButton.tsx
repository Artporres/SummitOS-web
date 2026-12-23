import { useNavigate } from 'react-router-dom';
import { Icon } from './Icon';

/** Previous screen, or the fallback when the app was opened directly on this one */
export function useGoBack(fallback: string) {
  const navigate = useNavigate();
  return () => {
    const isFirstEntry = !(window.history.state?.idx > 0);
    if (isFirstEntry) navigate(fallback, { replace: true });
    else navigate(-1);
  };
}

/** Every inner screen has one, always at the top left. The three main screens never do. */
export function BackButton({ fallback }: { fallback: string }) {
  const goBack = useGoBack(fallback);
  return (
    <button onClick={goBack} aria-label="Volver" style={{
      width: 44, height: 44, border: 'none', background: 'none', color: 'inherit', cursor: 'pointer',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <Icon name="arrow_back" size={24} />
    </button>
  );
}
