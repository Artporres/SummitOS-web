import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Colors } from '../theme/colors';
import { useUserProfileStore } from '../store/userProfileStore';
import type { SummitPrepInput, AltitudeExperience, BiologicalSex, CardioLevel, CardioType } from '../types';

const DEFAULT_PROFILE: SummitPrepInput = {
  age: 30,
  weightKg: 70,
  bodyFatPct: 18,
  trainingDaysPerWeek: 3,
  altitudeExperience: 'none',
  packWeightKg: 10,
};

export default function ProfileEditScreen() {
  const navigate = useNavigate();
  const { profile, setProfile } = useUserProfileStore();
  const [form, setForm] = useState<SummitPrepInput>(profile ?? DEFAULT_PROFILE);
  const [showExtended, setShowExtended] = useState(false);

  const update = <K extends keyof SummitPrepInput>(key: K, value: SummitPrepInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const handleSave = () => {
    setProfile(form);
    navigate('/profile');
  };

  return (
    <div style={styles.page}>
      <div style={styles.hero}>
        <button onClick={() => navigate('/profile')} style={styles.backBtn}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_back</span> Volver
        </button>
        <div style={styles.heroTitle}>{profile ? 'Editar perfil' : 'Crear perfil'}</div>
      </div>

      <div style={styles.content}>
        <div style={styles.sectionTitle}>Datos basicos</div>

        <NumberField label="Edad" value={form.age} min={15} max={70}
          onChange={(v) => update('age', v)} suffix="anos" />
        <NumberField label="Peso corporal" value={form.weightKg} min={40} max={150}
          onChange={(v) => update('weightKg', v)} suffix="kg" />
        <NumberField label="% Grasa corporal" value={form.bodyFatPct} min={5} max={50}
          onChange={(v) => update('bodyFatPct', v)} suffix="%" />

        <div style={styles.fieldRow}>
          <label style={styles.fieldLabel}>Dias de entrenamiento / semana</label>
          <div style={styles.stepper}>
            <button style={styles.stepBtn}
              onClick={() => update('trainingDaysPerWeek', Math.max(0, form.trainingDaysPerWeek - 1))}>
              −
            </button>
            <span style={styles.stepValue}>{form.trainingDaysPerWeek}</span>
            <button style={styles.stepBtn}
              onClick={() => update('trainingDaysPerWeek', Math.min(7, form.trainingDaysPerWeek + 1))}>
              +
            </button>
          </div>
        </div>

        <div style={styles.fieldRow}>
          <label style={styles.fieldLabel}>Experiencia en altitud</label>
          <select
            value={form.altitudeExperience}
            onChange={(e) => update('altitudeExperience', e.target.value as AltitudeExperience)}
            style={styles.select}
          >
            <option value="none">Sin experiencia</option>
            <option value="some">Algo de experiencia</option>
            <option value="experienced">Experimentado</option>
          </select>
        </div>

        <NumberField label="Peso mochila" value={form.packWeightKg} min={0} max={30}
          onChange={(v) => update('packWeightKg', v)} suffix="kg" />

        {/* Extended toggle */}
        <button onClick={() => setShowExtended(!showExtended)} style={styles.extendedToggle}>
          {showExtended ? 'Ocultar datos avanzados' : 'Datos avanzados (opcional)'}
        </button>

        {showExtended && (
          <div style={{ marginTop: 12 }}>
            <div style={styles.sectionTitle}>Fisiologia</div>

            <div style={styles.fieldRow}>
              <label style={styles.fieldLabel}>Sexo biologico</label>
              <select value={form.biologicalSex ?? ''} style={styles.select}
                onChange={(e) => update('biologicalSex', (e.target.value || undefined) as BiologicalSex | undefined)}>
                <option value="">No especificado</option>
                <option value="male">Masculino</option>
                <option value="female">Femenino</option>
                <option value="other">Otro</option>
                <option value="prefer_not_to_say">Prefiero no decir</option>
              </select>
            </div>

            <NumberField label="Altura" value={form.heightCm ?? 0} min={0} max={220}
              onChange={(v) => update('heightCm', v || undefined)} suffix="cm" />

            <div style={styles.sectionTitle}>Capacidad aerobica</div>

            <div style={styles.fieldRow}>
              <label style={styles.fieldLabel}>Cardio continuo (min)</label>
              <select value={form.continuousCardioMinutes ?? ''} style={styles.select}
                onChange={(e) => update('continuousCardioMinutes', (e.target.value || undefined) as CardioLevel | undefined)}>
                <option value="">No especificado</option>
                <option value="<30">Menos de 30 min</option>
                <option value="30-60">30-60 min</option>
                <option value="60-120">60-120 min</option>
                <option value="120-180">120-180 min</option>
                <option value="180+">Mas de 180 min</option>
              </select>
            </div>

            <div style={styles.fieldRow}>
              <label style={styles.fieldLabel}>Tipo de cardio</label>
              <select value={form.cardioType ?? ''} style={styles.select}
                onChange={(e) => update('cardioType', (e.target.value || undefined) as CardioType | undefined)}>
                <option value="">No especificado</option>
                <option value="running">Running</option>
                <option value="hiking">Hiking</option>
                <option value="mixed">Mixto</option>
              </select>
            </div>

            <NumberField label="Tiempo 5km" value={form.fiveKmTimeMinutes ?? 0} min={0} max={120}
              onChange={(v) => update('fiveKmTimeMinutes', v || undefined)} suffix="min" />

            <NumberField label="Ascenso 500m desnivel" value={form.ascent500mTimeMinutes ?? 0} min={0} max={180}
              onChange={(v) => update('ascent500mTimeMinutes', v || undefined)} suffix="min" />

            <CheckboxField label="Entrena en altitud"
              checked={form.trainedAtAltitude ?? false}
              onChange={(v) => update('trainedAtAltitude', v || undefined)} />

            <div style={styles.sectionTitle}>Fuerza especifica</div>

            <NumberField label="Step-ups con mochila" value={form.stepUpsWithPack ?? 0} min={0} max={200}
              onChange={(v) => update('stepUpsWithPack', v || undefined)} suffix="reps" />

            <NumberField label="Sentadillas bodyweight" value={form.maxBodyweightSquats ?? 0} min={0} max={200}
              onChange={(v) => update('maxBodyweightSquats', v || undefined)} suffix="reps" />

            <CheckboxField label="Entrenamiento excentrico"
              checked={form.eccentricTraining ?? false}
              onChange={(v) => update('eccentricTraining', v || undefined)} />

            <div style={styles.sectionTitle}>Historial de altitud</div>

            <NumberField label="Max altitud alcanzada" value={form.maxAltitudeReached ?? 0} min={0} max={9000}
              onChange={(v) => update('maxAltitudeReached', v || undefined)} suffix="m" />

            <CheckboxField label="Sintomas de altitud previos"
              checked={form.altitudeSymptoms ?? false}
              onChange={(v) => update('altitudeSymptoms', v || undefined)} />

            <NumberField label="Dias por encima de 3000m" value={form.daysAbove3000m ?? 0} min={0} max={365}
              onChange={(v) => update('daysAbove3000m', v || undefined)} suffix="dias" />
          </div>
        )}

        <button onClick={handleSave} style={styles.saveBtn}>
          {profile ? 'Guardar cambios' : 'Crear perfil'}
        </button>

        <div style={{ height: 32 }} />
      </div>
    </div>
  );
}

function NumberField({ label, value, min, max, onChange, suffix }: {
  label: string; value: number; min: number; max: number;
  onChange: (v: number) => void; suffix: string;
}) {
  return (
    <div style={styles.fieldRow}>
      <label style={styles.fieldLabel}>{label}</label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <input type="number" value={value || ''} min={min} max={max}
          onChange={(e) => onChange(Number(e.target.value) || 0)}
          style={styles.numberInput}
        />
        <span style={{ fontSize: 13, color: Colors.on_surface_variant }}>{suffix}</span>
      </div>
    </div>
  );
}

function CheckboxField({ label, checked, onChange }: {
  label: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div style={{ ...styles.fieldRow, cursor: 'pointer' }} onClick={() => onChange(!checked)}>
      <label style={styles.fieldLabel}>{label}</label>
      <div style={{
        width: 20, height: 20, borderRadius: 4, border: `2px solid ${checked ? Colors.primary : Colors.outline_variant}`,
        background: checked ? Colors.primary : 'transparent',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: Colors.on_primary, fontSize: 12, fontWeight: 700,
      }}>
        {checked ? <span className="material-symbols-outlined" style={{ fontSize: 14 }}>check</span> : ''}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { height: '100%', display: 'flex', flexDirection: 'column', background: Colors.surface, overflow: 'hidden' },
  hero: {
    background: `linear-gradient(180deg, #061b0e 0%, #041208 50%, #061b0e 100%)`,
    padding: '16px 20px 20px',
    paddingTop: 'max(16px, env(safe-area-inset-top, 16px))',
    flexShrink: 0,
  },
  backBtn: {
    background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: 8,
    color: Colors.on_primary, padding: '8px 14px', fontSize: 13, fontWeight: 600,
    cursor: 'pointer', marginBottom: 12,
  },
  heroTitle: {
    fontSize: 22, fontFamily: 'var(--font-display)', fontWeight: 800,
    color: Colors.on_primary, letterSpacing: '-0.5px',
  },
  content: { flex: 1, overflowY: 'auto', padding: '12px 16px' },
  sectionTitle: {
    fontSize: 14, fontWeight: 700, color: Colors.text_primary,
    marginBottom: 8, marginTop: 16, fontFamily: 'var(--font-display)',
  },
  fieldRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '14px 16px', background: Colors.surface,
    borderRadius: 10, marginBottom: 6,
  },
  fieldLabel: {
    fontSize: 14, color: Colors.text_primary, flex: 1,
  },
  numberInput: {
    width: 64, padding: '8px 10px', borderRadius: 6, border: `1px solid ${Colors.outline_variant}`,
    background: Colors.surface, fontSize: 14, color: Colors.text_primary,
    textAlign: 'right' as const, outline: 'none',
  },
  select: {
    padding: '8px 10px', borderRadius: 6, border: `1px solid ${Colors.outline_variant}`,
    background: Colors.surface, fontSize: 13, color: Colors.text_primary,
    outline: 'none',
  },
  stepper: {
    display: 'flex', alignItems: 'center', gap: 12,
  },
  stepBtn: {
    width: 32, height: 32, borderRadius: 6, border: 'none',
    background: Colors.surface_variant, color: Colors.text_primary,
    fontSize: 18, fontWeight: 700, cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  stepValue: {
    fontSize: 18, fontWeight: 700, fontFamily: 'var(--font-display)',
    minWidth: 24, textAlign: 'center',
  },
  extendedToggle: {
    width: '100%', padding: '14px 0', marginTop: 8,
    background: 'transparent', border: 'none',
    color: Colors.secondary, fontSize: 13, fontWeight: 600,
    cursor: 'pointer', textDecoration: 'underline',
    textDecorationColor: Colors.outline,
  },
  saveBtn: {
    width: '100%', padding: '16px 0', marginTop: 20,
    background: Colors.primary, color: Colors.on_primary,
    border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 700,
    cursor: 'pointer',
  },
};
