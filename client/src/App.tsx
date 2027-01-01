import React, { useEffect, useRef, useState } from 'react';
import { LeonidaLogo } from './components/LeonidaLogo';
import { LeonidaEngine } from './engine/game';
import { HudSnapshot } from './engine/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const miniRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LeonidaEngine | null>(null);
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const eng = new LeonidaEngine(canvasRef.current, setHud);
    eng.attachMinimap(miniRef.current);
    engineRef.current = eng;
    eng.start();
    return () => eng.destroy();
  }, []);

  useEffect(() => {
    if (engineRef.current && miniRef.current) {
      engineRef.current.attachMinimap(miniRef.current);
    }
  }, [hud?.paused]);

  const driving = Boolean(hud && hud.vehicleName !== 'ON FOOT');
  const carHpColor = hud && hud.vehicleHpPct < 35 ? '#ef4444' : hud && hud.vehicleHpPct < 65 ? '#f59e0b' : '#4ade80';

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', fontFamily: "'Inter', system-ui, -apple-system, sans-serif", userSelect: 'none' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />

      {hud && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={pillStyle}>{hud.fps} FPS</div>
                <div style={{ ...pillStyle, color: '#fde68a' }}>FLORIDA • {hud.district}</div>
                {hud.topSpeedKmh > 0 && (
                  <div style={{ ...pillStyle, color: '#f472b6' }}>TOP {hud.topSpeedKmh} KM/H</div>
                )}
                {hud.crashCount > 0 && (
                  <div style={{ ...pillStyle, color: '#fb923c' }}>CRASHES {hud.crashCount}</div>
                )}
              </div>
              <div style={{ background: 'rgba(10, 14, 24, 0.78)', backdropFilter: 'blur(10px)', borderLeft: '3px solid #f59e0b', borderRadius: 10, padding: '10px 14px', maxWidth: 295, boxShadow: '0 8px 24px rgba(0,0,0,0.35)' }}>
                <div style={{ fontSize: 10, color: '#fbbf24', fontWeight: 800, letterSpacing: '0.08em' }}>{hud.missionTag}</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#f8fafc', marginTop: 2 }}>{hud.missionTitle}</div>
                <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3, lineHeight: 1.4 }}>{hud.missionDesc}</div>
                <div style={{ height: 4, background: 'rgba(255,255,255,0.12)', borderRadius: 99, overflow: 'hidden', marginTop: 8 }}>
                  <div style={{ height: '100%', width: `${hud.missionProgress}%`, background: 'linear-gradient(90deg,#f59e0b,#4ade80)', transition: 'width 120ms linear' }} />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => engineRef.current?.summonHypercar()} style={btnStyle}>Hypercar (V)</button>
                {driving && hud.vehicleHpPct < 100 && (
                  <button type="button" onClick={() => engineRef.current?.repairVehicle()} style={{ ...btnStyle, borderColor: 'rgba(74,222,128,0.65)', color: '#86efac' }}>Repair $250 (K)</button>
                )}
                <button type="button" onClick={() => engineRef.current?.toggleUnderglow()} style={btnStyle}>Neon: {hud.underglowOn ? 'On' : 'Off'} (U)</button>
                <button type="button" onClick={() => engineRef.current?.toggleRadio()} style={btnStyle}>Vice FM: {hud.radioOn ? 'On' : 'Off'} (R)</button>
                <button type="button" onClick={() => engineRef.current?.cycleCamera()} style={btnStyle}>{hud.cameraLabel} (C)</button>
                <button type="button" onClick={() => engineRef.current?.cycleTime()} style={btnStyle}>{hud.timeLabel} (T)</button>
                <button type="button" onClick={() => setMuted(Boolean(engineRef.current?.toggleMute()))} style={btnStyle}>Audio: {muted ? 'Off' : 'On'}</button>
                <button type="button" onClick={() => engineRef.current?.setPaused(!hud.paused)} style={btnStyle}>Pause</button>
              </div>
              <div style={{ background: 'rgba(10, 14, 24, 0.8)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 12, padding: '10px 14px', minWidth: 224, boxShadow: '0 8px 24px rgba(0,0,0,0.35)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontWeight: 900 }}>
                  <span style={{ color: '#4ade80', fontSize: 20 }}>${hud.cash.toLocaleString()}</span>
                  <span style={{ color: '#38bdf8', fontSize: 12, letterSpacing: '0.06em' }}>{hud.clock}</span>
                </div>
                <div style={{ textAlign: 'right', color: '#fbbf24', margin: '3px 0 6px', fontSize: 13, letterSpacing: 2 }}>
                  {'★'.repeat(hud.wanted)}{'☆'.repeat(5 - hud.wanted)}
                </div>
                <div style={{ height: 6, background: 'rgba(255,255,255,0.12)', borderRadius: 99, overflow: 'hidden', marginBottom: 5 }}>
                  <div style={{ height: '100%', width: `${hud.hp}%`, background: 'linear-gradient(90deg,#dc2626,#f87171)' }} />
                </div>
                <div style={{ height: 6, background: 'rgba(255,255,255,0.12)', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${hud.armor}%`, background: 'linear-gradient(90deg,#0284c7,#38bdf8)' }} />
                </div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginTop: 8, color: '#e2e8f0' }}>
                  <span style={{ fontWeight: 700 }}>{hud.weaponName}</span>
                  <span style={{ color: '#fbbf24', fontWeight: 800 }}>{hud.weaponAmmo}</span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
              <div style={{ position: 'relative', width: 158, height: 158, borderRadius: 16, border: '2px solid rgba(255,255,255,0.28)', overflow: 'hidden', background: '#0b101d', boxShadow: '0 10px 30px rgba(0,0,0,0.45)' }}>
                <canvas ref={miniRef} width={158} height={158} style={{ width: '100%', height: '100%', display: 'block' }} />
                <div style={{ position: 'absolute', bottom: 5, left: 6, right: 6, textAlign: 'center', background: 'rgba(8,12,22,0.86)', borderRadius: 6, padding: '2px 6px', fontSize: 9, fontWeight: 800, letterSpacing: '0.06em', color: '#e2e8f0' }}>
                  {hud.district}
                </div>
              </div>
              <div style={{ background: 'rgba(10,14,24,0.72)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, padding: '7px 11px', fontSize: 11, color: '#cbd5e1', lineHeight: 1.55 }}>
                <div><strong style={{ color: '#fff' }}>WASD</strong> Move • <strong style={{ color: '#fff' }}>Shift</strong> Nitro / Sprint</div>
                <div><strong style={{ color: '#fff' }}>E</strong> Enter Car • <strong style={{ color: '#fff' }}>Space</strong> Drift • <strong style={{ color: '#fff' }}>K</strong> Repair</div>
                <div><strong style={{ color: '#fff' }}>U</strong> Neon • <strong style={{ color: '#fff' }}>R</strong> Vice FM • <strong style={{ color: '#fff' }}>H</strong> Horn</div>
              </div>
            </div>

            <div style={{ background: 'rgba(10, 14, 24, 0.82)', backdropFilter: 'blur(10px)', border: hud.nitroActive ? '1px solid rgba(56,189,248,0.75)' : '1px solid rgba(255,255,255,0.16)', borderRadius: 14, padding: '10px 16px', textAlign: 'right', minWidth: 230, boxShadow: '0 10px 28px rgba(0,0,0,0.4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 14 }}>
                <span style={{ fontSize: 13, fontWeight: 900, color: '#38bdf8', letterSpacing: '0.06em' }}>{hud.gear}</span>
                <span style={{ fontSize: 28, fontWeight: 900, color: '#f8fafc', fontVariantNumeric: 'tabular-nums' }}>
                  {hud.speedKmh} <span style={{ fontSize: 11, color: '#94a3b8' }}>KM/H</span>
                </span>
              </div>
              <div style={{ height: 5, background: 'rgba(255,255,255,0.12)', borderRadius: 99, overflow: 'hidden', margin: '6px 0 4px' }}>
                <div style={{ height: '100%', width: `${Math.round(hud.rpmRatio * 100)}%`, background: 'linear-gradient(90deg,#38bdf8,#f59e0b,#ef4444)', transition: 'width 60ms linear' }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: driving ? 4 : 6 }}>
                <span style={{ fontSize: 9, fontWeight: 900, color: hud.nitroActive ? '#38bdf8' : '#94a3b8', letterSpacing: '0.08em' }}>NITRO</span>
                <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${hud.nitroPct}%`, background: hud.nitroActive ? 'linear-gradient(90deg,#22d3ee,#a855f7)' : '#38bdf8', transition: 'width 60ms linear' }} />
                </div>
              </div>
              {driving && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <span style={{ fontSize: 9, fontWeight: 900, color: carHpColor, letterSpacing: '0.08em' }}>BODY</span>
                  <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 99, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${hud.vehicleHpPct}%`, background: carHpColor, transition: 'width 100ms linear' }} />
                  </div>
                </div>
              )}
              <div style={{ fontSize: 12, color: '#f8fafc', fontWeight: 800 }}>{hud.vehicleName}</div>
              <div style={{ fontSize: 10, color: '#f472b6', fontWeight: 700, letterSpacing: '0.07em' }}>{hud.vehicleCategory}</div>
            </div>
          </div>
        </div>
      )}

      {hud && !hud.paused && hud.nearbyVehicle && (
        <div style={{ position: 'absolute', bottom: 108, left: '50%', transform: 'translateX(-50%)', background: 'rgba(10, 14, 24, 0.88)', border: '1px solid rgba(56, 189, 248, 0.5)', borderRadius: 999, padding: '7px 16px', fontSize: 12, fontWeight: 700, color: '#f8fafc', pointerEvents: 'none' }}>
          Press <span style={{ color: '#38bdf8', fontWeight: 900 }}>E</span> to drive <span style={{ color: '#fbbf24' }}>{hud.nearbyVehicle}</span>
        </div>
      )}

      {hud?.bannerVisible && (
        <div style={{ position: 'absolute', top: '18%', left: '50%', transform: 'translateX(-50%)', background: 'rgba(10, 14, 24, 0.92)', backdropFilter: 'blur(10px)', border: '1px solid rgba(244, 114, 182, 0.65)', borderRadius: 14, padding: '12px 26px', textAlign: 'center', pointerEvents: 'none' }}>
          <div style={{ fontSize: 20, fontWeight: 900, color: '#f8fafc', letterSpacing: '0.05em' }}>{hud.bannerTitle}</div>
          <div style={{ fontSize: 11, color: '#f472b6', fontWeight: 800, letterSpacing: '0.1em', marginTop: 2 }}>{hud.bannerSub}</div>
        </div>
      )}

      {hud?.paused && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(7, 10, 18, 0.62)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 18 }}>
          <div style={{ width: '100%', maxWidth: 440, background: 'rgba(12, 16, 28, 0.92)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 22, padding: '30px 28px', textAlign: 'center', boxShadow: '0 24px 64px rgba(0,0,0,0.6)' }}>
            <LeonidaLogo />
            <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 6, lineHeight: 1.55 }}>
              Ocean Drive • Vice Beach • Brickell Skyline • Realistic Hypercars & Living Florida Streets
            </div>
            <button
              type="button"
              id="enter-leonida-btn"
              onClick={() => engineRef.current?.setPaused(false)}
              style={{ width: '100%', marginTop: 18, padding: 14, border: 'none', borderRadius: 12, background: 'linear-gradient(90deg,#f43f5e,#f97316)', color: '#fff', fontWeight: 900, fontSize: 15, letterSpacing: '0.08em', cursor: 'pointer', boxShadow: '0 10px 24px rgba(244,63,94,0.35)' }}
            >
              {hud.gameOver ? 'RESPAWN AT VICE BEACH' : 'ENTER LEONIDA'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const pillStyle: React.CSSProperties = {
  background: 'rgba(10, 14, 24, 0.78)',
  backdropFilter: 'blur(8px)',
  border: '1px solid rgba(255,255,255,0.14)',
  borderRadius: 999,
  padding: '5px 12px',
  fontSize: 11,
  fontWeight: 800,
  color: '#38bdf8',
  letterSpacing: '0.05em'
};

const btnStyle: React.CSSProperties = {
  background: 'rgba(10, 14, 24, 0.82)',
  backdropFilter: 'blur(8px)',
  border: '1px solid rgba(255,255,255,0.18)',
  color: '#f8fafc',
  borderRadius: 9,
  padding: '6px 11px',
  fontSize: 11,
  fontWeight: 700,
  cursor: 'pointer'
};