import { useState } from 'react';
import { useStore } from '../store';
import { SHAPES, paramRanges, clamp } from '../lib/params';
import Viewer from '../three/Viewer';

const FALLBACK = paramRanges(null);
const STEP_LABELS = ['Basics', 'Shape', 'Measure', 'Review'];
const TITLES = [
  'Let’s start with the basics',
  'Choose your body shape',
  'Refine your measurements',
  'Your avatar is ready',
];
const SUBS = [
  'Pick how you identify and set your height — this calibrates the base proportions of your 3D avatar.',
  'Select the silhouette that fits you best. You can fine-tune everything in the next step.',
  'Drag to dial in waist, chest and hip. The live preview updates in real time.',
  'Review your measurements, tweak anything, then save to start trying on.',
];
const GENDERS = [
  { label: 'Woman', icon: '♀' },
  { label: 'Man', icon: '♂' },
  { label: 'Non-binary', icon: '⚧' },
];

function Stepper({ step }) {
  return (
    <div className="stepper">
      {STEP_LABELS.map((label, i) => {
        const n = i + 1;
        const done = step > n;
        const cur = step === n;
        return (
          <div className="step" key={label} style={{ flex: i < 3 ? 1 : '0 0 auto' }}>
            <div className="step-col">
              <div className={'step-dot' + (done ? ' done' : cur ? ' cur' : '')}>{done ? '✓' : n}</div>
              <span className={'step-lbl' + (cur ? ' cur' : '')}>{label}</span>
            </div>
            {i < 3 && <div className={'step-line' + (done ? ' done' : '')} />}
          </div>
        );
      })}
    </div>
  );
}

export default function AvatarWizard() {
  const { body, setBody, setShape, saveBody, ranges: r, wStep, nextStep, backStep, showToast } = useStore();
  const ranges = r || FALLBACK;
  const [gender, setGender] = useState('Woman');

  const applyShape = (key) => {
    const sh = SHAPES[key];
    setShape(key, {
      chest: clamp(Math.round(ranges.chest.def * sh.chest), ranges.chest.min, ranges.chest.max),
      waist: clamp(Math.round(ranges.waist.def * sh.waist), ranges.waist.min, ranges.waist.max),
      hip:   clamp(Math.round(ranges.hip.def * sh.hip),     ranges.hip.min,   ranges.hip.max),
      bust:  clamp(sh.bust,   ranges.bust.min,   ranges.bust.max),
      glutes:clamp(sh.glutes, ranges.glutes.min, ranges.glutes.max),
    });
  };

  const measures = [
    { id: 'waist', label: 'Waist' },
    { id: 'chest', label: 'Chest' },
    { id: 'hip',   label: 'Hip' },
  ];
  const summary = [
    { k: 'Gender', v: gender },
    { k: 'Height', v: body.height + 'cm' },
    { k: 'Shape', v: SHAPES[body.shape]?.label || '—' },
    { k: 'Waist', v: body.waist + 'cm' },
    { k: 'Chest', v: body.chest + 'cm' },
    { k: 'Hip', v: body.hip + 'cm' },
  ];

  const onNext = () => {
    if (wStep === 4) { saveBody(); showToast('Avatar saved ✓ — step into the studio'); }
    nextStep();
  };

  return (
    <div className="wizard">
      <section className="wizard-main">
        <div className="wizard-inner">
          <Stepper step={wStep} />

          <span className="wizard-eyebrow">Step {wStep} of 4</span>
          <h1 className="wizard-title">{TITLES[wStep - 1]}</h1>
          <p className="wizard-sub">{SUBS[wStep - 1]}</p>

          {wStep === 1 && (
            <>
              <div className="gender-row">
                {GENDERS.map((g) => (
                  <button key={g.label} className={'gender-card' + (gender === g.label ? ' active' : '')} onClick={() => setGender(g.label)}>
                    <span className="ico">{g.icon}</span>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{g.label}</span>
                  </button>
                ))}
              </div>
              <label className="step-lbl" style={{ color: 'var(--muted)' }}>Height — {body.height} cm</label>
              <input type="range" min={ranges.height.min} max={ranges.height.max} value={body.height}
                onChange={(e) => setBody({ height: +e.target.value })} style={{ marginTop: 14 }} />
              <div className="range-meta"><span>{ranges.height.min}cm</span><span>{ranges.height.max}cm</span></div>
            </>
          )}

          {wStep === 2 && (
            <div className="shape-grid">
              {Object.keys(SHAPES).map((k) => (
                <button key={k} className={'shape-card' + (body.shape === k ? ' active' : '')} onClick={() => applyShape(k)}>
                  <div style={{ width: 38, height: 72, borderRadius: 30, background: 'linear-gradient(180deg,var(--panel2),var(--panel))', border: '1px solid var(--border2)' }} />
                  <span style={{ fontSize: 11, fontWeight: 600 }}>{SHAPES[k].label}</span>
                </button>
              ))}
            </div>
          )}

          {wStep === 3 && (
            <div className="measure-block">
              {measures.map((m) => {
                const rg = ranges[m.id];
                return (
                  <div key={m.id}>
                    <div className="hd">
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{m.label}</span>
                      <span className="v">{body[m.id]} cm</span>
                    </div>
                    <input type="range" min={rg.min} max={rg.max} value={body[m.id]}
                      onChange={(e) => setBody({ [m.id]: +e.target.value })} />
                  </div>
                );
              })}
            </div>
          )}

          {wStep === 4 && (
            <div className="summary-grid">
              {summary.map((s) => (
                <div className="summary-card" key={s.k}>
                  <div className="k">{s.k}</div>
                  <div className="v">{s.v}</div>
                </div>
              ))}
            </div>
          )}

          <div className="wizard-actions">
            {wStep > 1 && (
              <button className="btn-ghost" style={{ height: 48, padding: '0 26px' }} onClick={backStep}>Back</button>
            )}
            <button className="btn-primary" style={{ flex: 1 }} onClick={onNext}>
              {wStep < 4 ? 'Continue' : 'Save Avatar & Start'}
            </button>
          </div>
        </div>
      </section>

      <aside className="wizard-preview">
        <div className="tag">LIVE PREVIEW</div>
        <div className="canvas" style={{ animation: 'floaty 6s ease-in-out infinite' }}>
          <Viewer body={body} outfit={null} size="M" spin />
        </div>
        <div className="read">{body.height}cm · {SHAPES[body.shape]?.label || 'Custom'}</div>
      </aside>
    </div>
  );
}
