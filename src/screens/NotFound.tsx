import { Link } from 'react-router-dom';
import { ui } from '../theme/ui';

export default function NotFound() {
  return (
    <div style={ui.screen}>
      <div style={{ ...ui.content, margin: 'auto', gap: 12 }}>
        <h1 style={ui.h1}>No encontramos esta página</h1>
        <p style={ui.body}>Puede que la ruta ya no esté en el catálogo.</p>
        <Link to="/atlas" replace style={{ ...ui.primary, marginTop: 12 }}>Ir al Atlas</Link>
      </div>
    </div>
  );
}
