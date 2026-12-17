"use client";

import React, { useId } from "react";

interface UbuntuFolderIconProps {
  size?: number;
  /** Warna folder (untuk proyek pakai warna proyek, untuk grup pakai monochrome tema) */
  color?: string;
}

/**
 * Ikon folder bergaya Ubuntu Yaru yang bersih (tanpa ikon di dalam folder).
 * Mendukung warna dinamis dari proyek maupun warna monochrome tema aplikasi.
 */
export function UbuntuFolderIcon({
  size = 136,
  color = "#262626",
}: UbuntuFolderIconProps) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, "");
  const frontShadeId = `ubuntu-folder-shade-${safeId}`;
  const shadowId = `ubuntu-folder-shadow-${safeId}`;

  return (
    <svg
      width={size}
      height={Math.round((size * 72) / 84)}
      viewBox="6 13 84 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="ubuntu-folder-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={frontShadeId}
          x1="48"
          y1="28"
          x2="48"
          y2="81"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.08" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.06" />
        </linearGradient>
        <filter
          id={shadowId}
          x="6"
          y="14"
          width="84"
          height="74"
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feDropShadow
            dx="0"
            dy="2"
            stdDeviation="2"
            floodColor="#141414"
            floodOpacity="0.14"
          />
        </filter>
      </defs>

      <g filter={`url(#${shadowId})`}>
        {/* Tab & badan belakang folder */}
        <path
          d="M10 23C10 18.5817 13.5817 15 18 15H34.3431C36.4649 15 38.4997 15.8429 40 17.3431L44.6569 22C45.407 22.7501 46.4244 23.1716 47.4853 23.1716H78C82.4183 23.1716 86 26.7533 86 31.1716V73C86 77.4183 82.4183 81 78 81H18C13.5817 81 10 77.4183 10 73V23Z"
          fill={color}
        />
        {/* Gelapkan sedikit bagian belakang tab agar tetap kontras */}
        <path
          d="M10 23C10 18.5817 13.5817 15 18 15H34.3431C36.4649 15 38.4997 15.8429 40 17.3431L44.6569 22C45.407 22.7501 46.4244 23.1716 47.4853 23.1716H78C82.4183 23.1716 86 26.7533 86 31.1716V73C86 77.4183 82.4183 81 78 81H18C13.5817 81 10 77.4183 10 73V23Z"
          fill="#000000"
          fillOpacity="0.12"
        />

        {/* Lembar kertas tipis di dalam folder (ciri khas Yaru) */}
        <rect
          x="16"
          y="25"
          width="64"
          height="22"
          rx="4"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />

        {/* Tutup depan folder */}
        <path
          d="M10 34C10 30.6863 12.6863 28 16 28H80C83.3137 28 86 30.6863 86 34V73C86 77.4183 82.4183 81 78 81H18C13.5817 81 10 77.4183 10 73V34Z"
          fill={color}
        />
        <path
          d="M10 34C10 30.6863 12.6863 28 16 28H80C83.3137 28 86 30.6863 86 34V73C86 77.4183 82.4183 81 78 81H18C13.5817 81 10 77.4183 10 73V34Z"
          fill={`url(#${frontShadeId})`}
        />

        {/* Highlight tepi atas tutup depan */}
        <path
          d="M16 28.6H80C82.9823 28.6 85.4 31.0177 85.4 34V35.2C85.4 31.9967 82.9823 29.6 80 29.6H16C13.0177 29.6 10.6 31.9967 10.6 35.2V34C10.6 31.0177 13.0177 28.6 16 28.6Z"
          fill="#FFFFFF"
          fillOpacity="0.18"
        />

        {/* Garis lipatan bawah halus */}
        <path
          d="M10.5 72.5C10.5 76.6421 13.8579 80 18 80H78C82.1421 80 85.5 76.6421 85.5 72.5"
          stroke="#000000"
          strokeOpacity="0.12"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}
