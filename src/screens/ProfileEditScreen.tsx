import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Colors } from '../theme/colors';
import { useUserProfileStore } from '../store/userProfileStore';
import {
  AUTONOMY_OPTIONS, CONSECUTIVE_OPTIONS, EQUIPMENT_OPTIONS, GAIN_OPTIONS, NAVIGATION_OPTIONS, NUMBER_LIMITS,
  OUTING_OPTIONS, SLEPT_ALTITUDE_OPTIONS, SYMPTOM_OPTIONS, TERRAIN_OPTIONS, TRAINING_OPTIONS,
  isCompleteProfile, missingAnswers,
} from '../utils/profileQuestions';
import type { Option } from '../utils/profileQuestions';
import type { MountainProfile } from '../types';

type Key = keyof MountainProfile;

const QUESTIONS: Key[][] = [
  ['trainingDaysPerWeek'], ['longestOutingHours'], ['maxDailyGainM'], ['consecutiveDays'],
  ['age', 'weightKg', 'packWeightKg'],
  ['terrain'], ['navigation'], ['equipment'], ['sleptAltitudeM', 'altitudeSymptoms'], ['autonomy'],
];

export default function ProfileEditScreen() {
  const navigate = useNavigate();
  const { profile, profileDraft, setProfile } = useUserProfileStore();
  // Only edits live here, so answers loaded from storage after mount still show up.
  const [edits, setEdits] = useState<Partial<MountainProfile>>({});
  const [showErrors, setShowErrors] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const form: Partial<MountainProfile> = { ...(profile ?? profileDraft ?? {}), ...edits };
  const missing = missingAnswers(form);
  const answered = QUESTIONS.filter((keys) => keys.every((k) => !missing.includes(k))).length;

  const set = <K extends Key>(key: K, value: MountainProfile[K] | undefined) =>
    setEdits((e) => ({ ...e, [key]: value }));
  const hasError = (...keys: Key[]) => showErrors && keys.some((k) => missing.includes(k));

  const handleSave = () => {
    if (isCompleteProfile(form)) {
      setProfile(form);
      navigate('/profile');
      return;
    }
    setShowErrors(true);
    const index = QUESTIONS.findIndex((keys) => keys.some((k) => missing.includes(k)));
    contentRef.current?.querySelector(`[data-question="${index + 1}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div style={styles.page}>
      <div style={styles.hero}>
        <button onClick={() => navigate('/profile')} style={styles.backBtn}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_back</span> Volver
        </button>
        <h1 style={styles.heroTitle}>{profile ? 'Editar perfil' : 'Tu perfil de montaña'}</h1>
        <div style={styles.progressRow}>
          <div style={styles.progressTrack}>
            <div style={{ ...styles.progressFill, width: `${(answered / QUESTIONS.length) * 100}%` }} />
          </div>
          <span>{answered} de {QUESTIONS.length}</span>
        </div>
      </div>

      <div style={styles.content} ref={contentRef}>
        <p style={styles.intro}>
          {profileDraft
            ? 'Hemos renovado el cuestionario. Conservamos los datos que siguen siendo válidos; completa el resto.'
            : 'Responde con lo que ya has hecho, no con lo que crees que podrías hacer.'}
        </p>

        <SectionHeader title="Condición física" subtitle="Piensa en los últimos 3 meses" />

        <Question n={1} title="¿Cuántos días por semana haces actividad física?" error={hasError('trainingDaysPerWeek')}>
          <Choices compact label="Días por semana" options={TRAINING_OPTIONS} value={form.trainingDaysPerWeek} onChange={(v) => set('trainingDaysPerWeek', v)} />
        </Question>
        <Question n={2} title="¿Cuánto duró tu salida más larga?" error={hasError('longestOutingHours')}>
          <Choices compact label="Salida más larga" options={OUTING_OPTIONS} value={form.longestOutingHours} onChange={(v) => set('longestOutingHours', v)} />
        </Question>
        <Question n={3} title="¿Cuál es el mayor desnivel que has subido en un día?" error={hasError('maxDailyGainM')}>
          <Choices compact label="Mayor desnivel" options={GAIN_OPTIONS} value={form.maxDailyGainM} onChange={(v) => set('maxDailyGainM', v)} />
        </Question>
        <Question n={4} title="¿Cuántos días seguidos has caminado con mochila?" hint="En cualquier momento, no solo en los últimos 3 meses" error={hasError('consecutiveDays')}>
          <Choices compact label="Días seguidos" options={CONSECUTIVE_OPTIONS} value={form.consecutiveDays} onChange={(v) => set('consecutiveDays', v)} />
        </Question>
        <Question n={5} title="Datos para ajustar la carga" hint="La edad solo adapta el plan de entrenamiento, no resta puntos"
          error={hasError('age', 'weightKg', 'packWeightKg')} errorText="Revisa estos datos">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            <NumberInput field="age" label="Edad" unit="años" value={form.age} onChange={(v) => set('age', v)} />
            <NumberInput field="weightKg" label="Tu peso" unit="kg" value={form.weightKg} onChange={(v) => set('weightKg', v)} />
            <NumberInput field="packWeightKg" label="Mochila" unit="kg" value={form.packWeightKg} onChange={(v) => set('packWeightKg', v)} />
          </div>
        </Question>

        <SectionHeader title="Experiencia técnica" subtitle="En toda tu trayectoria" />

        <Question n={6} title="¿Cuál es el terreno más difícil que has superado con seguridad?" error={hasError('terrain')}>
          <Choices label="Terreno" options={TERRAIN_OPTIONS} value={form.terrain} onChange={(v) => set('terrain', v)} />
        </Question>
        <Question n={7} title="¿Cómo te orientas en la montaña?" error={hasError('navigation')}>
          <Choices label="Orientación" options={NAVIGATION_OPTIONS} value={form.navigation} onChange={(v) => set('navigation', v)} />
        </Question>
        <Question n={8} title="¿Qué material técnico sabes usar?" error={hasError('equipment')}>
          <Choices label="Material técnico" options={EQUIPMENT_OPTIONS} value={form.equipment} onChange={(v) => set('equipment', v)} />
        </Question>
        <Question n={9} title="¿A qué altitud máxima has dormido?" error={hasError('sleptAltitudeM', 'altitudeSymptoms')} errorText="Responde a las dos partes">
          <Choices compact label="Altitud máxima" options={SLEPT_ALTITUDE_OPTIONS} value={form.sleptAltitudeM} onChange={(v) => set('sleptAltitudeM', v)} />
          <div style={styles.subQuestion}>¿Has tenido síntomas de mal de altura?</div>
          <Choices label="Síntomas de altitud" options={SYMPTOM_OPTIONS} value={form.altitudeSymptoms} onChange={(v) => set('altitudeSymptoms', v)} />
        </Question>
        <Question n={10} title="¿Cómo sueles ir a la montaña?" error={hasError('autonomy')}>
          <Choices label="Autonomía" options={AUTONOMY_OPTIONS} value={form.autonomy} onChange={(v) => set('autonomy', v)} />
        </Question>
      </div>

      <div style={styles.footer}>
        <button onClick={handleSave} style={styles.saveBtn}>
          {profile ? 'Guardar cambios' : 'Guardar perfil'}
        </button>
      </div>
    </div>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div style={styles.sectionHeader}>
      <h2 style={styles.sectionTitle}>{title}</h2>
      <span style={{ fontSize: 13, color: Colors.text_secondary }}>{subtitle}</span>
    </div>
  );
}

function Question({ n, title, hint, error, errorText = 'Falta esta respuesta', children }: {
  n: number; title: string; hint?: string; error: boolean; errorText?: string; children: React.ReactNode;
}) {
  return (
    <section data-question={n} style={{ ...styles.question, borderColor: error ? Colors.danger : Colors.border }}>
      <h3 style={styles.questionTitle}>{title}</h3>
      {hint && <p style={styles.hint}>{hint}</p>}
      {error && <p role="alert" style={{ ...styles.hint, color: Colors.danger, fontWeight: 600 }}>{errorText}</p>}
      <div style={{ marginTop: 12 }}>{children}</div>
    </section>
  );
}

function Choices<T extends string | number>({ label, options, value, onChange, compact }: {
  label: string; options: Option<T>[]; value: T | undefined; onChange: (v: T) => void; compact?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label}
      style={{ display: 'flex', gap: 8, flexDirection: compact ? 'row' : 'column', flexWrap: compact ? 'wrap' : 'nowrap' }}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button key={String(o.value)} type="button" role="radio" aria-checked={selected} onClick={() => onChange(o.value)}
            style={{
              ...styles.choice,
              ...(compact ? { textAlign: 'center' } : { width: '100%' }),
              background: selected ? Colors.primary : Colors.canvas,
              borderColor: selected ? Colors.primary : Colors.border,
              color: selected ? Colors.on_primary : Colors.text_primary,
            }}>
            <span style={{ fontWeight: 600 }}>{o.label}</span>
            {o.hint && (
              <span style={{ display: 'block', fontSize: 12, marginTop: 2, color: selected ? 'rgba(255,255,255,0.75)' : Colors.text_secondary }}>
                {o.hint}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function NumberInput({ field, label, unit, value, onChange }: {
  field: keyof typeof NUMBER_LIMITS; label: string; unit: string;
  value: number | undefined; onChange: (v: number | undefined) => void;
}) {
  const { min, max } = NUMBER_LIMITS[field];
  return (
    <label style={{ fontSize: 12, fontWeight: 600, color: Colors.text_secondary, minWidth: 0 }}>
      {label} ({unit})
      <input type="number" inputMode="numeric" min={min} max={max} value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
        style={styles.numberInput} />
    </label>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { height: '100%', display: 'flex', flexDirection: 'column', background: Colors.canvas, overflow: 'hidden' },
  hero: {
    background: Colors.primary, padding: '16px 20px',
    paddingTop: 'max(16px, env(safe-area-inset-top, 16px))', flexShrink: 0,
  },
  backBtn: {
    background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: 12,
    color: Colors.on_primary, padding: '8px 14px', fontSize: 13, fontWeight: 600,
    cursor: 'pointer', marginBottom: 12, display: 'inline-flex', alignItems: 'center', gap: 6,
  },
  heroTitle: { fontSize: 24, fontFamily: 'var(--font-display)', fontWeight: 700, color: Colors.on_primary },
  progressRow: { display: 'flex', alignItems: 'center', gap: 12, marginTop: 12, fontSize: 12, fontWeight: 600, color: Colors.on_primary },
  progressTrack: { flex: 1, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  progressFill: { height: '100%', background: Colors.tertiary_container, transition: 'width 200ms ease' },
  content: { flex: 1, overflowY: 'auto', padding: 16 },
  intro: { fontSize: 14, lineHeight: 1.5, color: Colors.text_secondary },
  sectionHeader: { margin: '24px 0 12px', paddingLeft: 12, borderLeft: `4px solid ${Colors.tertiary_container}` },
  sectionTitle: { fontSize: 20, fontWeight: 700, fontFamily: 'var(--font-display)', color: Colors.text_primary },
  question: { background: Colors.surface, border: '1px solid', borderRadius: 16, padding: 16, marginBottom: 12 },
  questionTitle: { fontSize: 15, fontWeight: 700, lineHeight: 1.4, color: Colors.text_primary },
  subQuestion: { fontSize: 14, fontWeight: 700, margin: '16px 0 8px', color: Colors.text_primary },
  hint: { fontSize: 13, lineHeight: 1.4, marginTop: 4, color: Colors.text_secondary },
  choice: {
    border: '1px solid', borderRadius: 12, padding: '10px 14px', minHeight: 44, minWidth: 44,
    fontSize: 14, textAlign: 'left', cursor: 'pointer',
  },
  numberInput: {
    display: 'block', width: '100%', marginTop: 6, padding: '10px 12px', minHeight: 44, borderRadius: 12,
    border: `1px solid ${Colors.border}`, background: Colors.canvas, fontSize: 16, fontWeight: 600, color: Colors.text_primary,
  },
  footer: { flexShrink: 0, padding: '12px 16px', background: Colors.surface, borderTop: `1px solid ${Colors.border}` },
  saveBtn: {
    width: '100%', padding: '14px 0', background: Colors.tertiary_container, color: Colors.on_primary,
    border: 'none', borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: 'pointer',
  },
};
