import React from 'react';

export function LeonidaLogo() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
      <svg
        width="240"
        height="112"
        viewBox="0 0 240 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Leonida Vice Logo"
      >
        <defs>
          <linearGradient id="lvSunset" x1="20" y1="8" x2="220" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff2e93" />
            <stop offset="50%" stopColor="#ff9a3c" />
            <stop offset="100%" stopColor="#00f0ff" />
          </linearGradient>
          <linearGradient id="lvGlow" x1="120" y1="0" x2="120" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff2e93" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#00f0ff" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        <circle cx="120" cy="54" r="44" fill="url(#lvGlow)" />
        <path d="M74 62h92" stroke="#ff9a3c" strokeWidth="1.5" strokeOpacity="0.45" />
        <path d="M84 72h72" stroke="#00f0ff" strokeWidth="1.5" strokeOpacity="0.45" />

        <path d="M58 92c3-22 8-38 14-48-10-4-19-2-26 4 6-10 16-14 27-12-8-8-18-11-28-9 9-7 21-8 31-1-3-9-9-15-17-19 10 0 18 5 23 14 4-8 11-13 20-15-8 5-13 12-15 21 9-4 19-4 28 2-10-1-19 1-27 7 7 2 13 7 17 14-7-5-14-7-22-7-5 10-9 26-11 49H58z" fill="#0d0818" opacity="0.72" />
        <path d="M182 92c-3-22-8-38-14-48 10-4 19-2 26 4-6-10-16-14-27-12 8-8 18-11 28-9-9-7-21-8-31-1 3-9 9-15 17-19-10 0-18 5-23 14-4-8-11-13-20-15 8 5 13 12 15 21-9-4-19-4-28 2 10-1 19 1 27 7-7 2-13 7-17 14 7-5 14-7 22-7 5 10 9 26 11 49h14z" fill="#0d0818" opacity="0.72" />

        <text
          x="120"
          y="74"
          textAnchor="middle"
          fill="url(#lvSunset)"
          stroke="#0b0714"
          strokeWidth="3"
          paintOrder="stroke"
          fontFamily="Impact, Arial Black, system-ui, sans-serif"
          fontSize="66"
          fontWeight="900"
          letterSpacing="4"
        >
          LV
        </text>
        <text
          x="120"
          y="100"
          textAnchor="middle"
          fill="#f7f4ff"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontSize="13"
          fontWeight="900"
          letterSpacing="6"
        >
          LEONIDA VICE
        </text>
      </svg>
    </div>
  );
}