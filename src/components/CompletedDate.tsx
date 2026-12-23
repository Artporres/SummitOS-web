import { useState } from 'react';
import { useUserProfileStore } from '../store/userProfileStore';
import { ui } from '../theme/ui';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const OLDEST_YEAR = 1970;

/** 'YYYY-MM' -> 'Mayo 2025', 'YYYY' -> '2025' */
export function formatCompletedOn(date: string): string {
  const [year, month] = date.split('-');
  return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
}

/** The month is optional: many people only remember the year */
export function CompletedDate({ routeId }: { routeId: string }) {
  const date = useUserProfileStore((s) => s.myRoutes[routeId]?.completedOn);
  const setCompletedOn = useUserProfileStore((s) => s.setCompletedOn);
  const [today] = useState(() => new Date());
  const [year = '', month = ''] = date?.split('-') ?? [];
  const thisYear = today.getFullYear();
  const years = Array.from({ length: thisYear - OLDEST_YEAR + 1 }, (_, i) => String(thisYear - i));
  const monthsIn = (y: string) => (Number(y) === thisYear ? today.getMonth() + 1 : 12);
  const save = (y: string, m: string) =>
    setCompletedOn(routeId, !y ? null : m && Number(m) <= monthsIn(y) ? `${y}-${m}` : y);

  return (
    <fieldset style={{ border: 'none', padding: '4px 0 16px' }}>
      <legend style={{ ...ui.meta, paddingBottom: 8 }}>¿Cuándo la hiciste?</legend>
      <div style={{ display: 'flex', gap: 8 }}>
        <select aria-label="Año" value={year} onChange={(e) => save(e.target.value, month)} style={{ ...ui.input, flex: 1 }}>
          <option value="">Año</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        {year && (
          <select aria-label="Mes" value={month} onChange={(e) => save(year, e.target.value)} style={{ ...ui.input, flex: 1 }}>
            <option value="">Sin mes</option>
            {MONTHS.slice(0, monthsIn(year)).map((name, i) => (
              <option key={name} value={String(i + 1).padStart(2, '0')}>{name}</option>
            ))}
          </select>
        )}
      </div>
    </fieldset>
  );
}
