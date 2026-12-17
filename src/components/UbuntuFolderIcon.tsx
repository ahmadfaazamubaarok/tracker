"use client";

import React, { useId } from "react";

interface UbuntuFolderIconProps {
  size?: number;
  /** Warna folder (untuk proyek pakai warna proyek, untuk grup pakai monochrome tema) */
  color?: string;
}

/**
 * Ikon folder flat bergaya Ubuntu Yaru (tanpa gradasi dan tanpa ikon di dalam).
 * Mendukung warna dinamis dari proyek maupun warna monochrome tema aplikasi.
 */
export function UbuntuFolderIcon({
  size = 136,
  color = "#262626",
}: UbuntuFolderIconProps) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, "");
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
            floodOpacity="0.12"
          />
        </filter>
      </defs>

      <g filter={`url(#${shadowId})`}>
        {/* Tab & badan belakang folder */}
        <path
          d="M10 23C10 18.5817 13.5817 15 18 15H34.3431C36.4649 15 38.4997 15.8429 40 17.3431L44.6569 22C45.407 22.7501 46.4244 23.1716 47.4853 23.1716H78C82.4183 23.1716 86 26.7533 86 31.1716V73C86 77.4183 82.4183 81 78 81H18C13.5817 81 10 77.4183 10 73V23Z"
          fill={color}
        />
        <path
          d="M10 23C10 18.5817 13.5817 15 18 15H34.3431C36.4649 15 38.4997 15.8429 40 17.3431L44.6569 22C45.407 22.7501 46.4244 23.1716 47.4853 23.1716H78C82.4183 23.1716 86 26.7533 86 31.1716V73C86 77.4183 82.4183 81 78 81H18C13.5817 81 10 77.4183 10 73V23Z"
          fill="#000000"
          fillOpacity="0.16"
        />

        {/* Lembar kertas tipis di dalam folder */}
        <rect
          x="16"
          y="25"
          width="64"
          height="22"
          rx="4"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />

        {/* Tutup depan folder (warna solid flat) */}
        <path
          d="M10 34C10 30.6863 12.6863 28 16 28H80C83.3137 28 86 30.6863 86 34V73C86 77.4183 82.4183 81 78 81H18C13.5817 81 10 77.4183 10 73V34Z"
          fill={color}
        />
      </g>
    </svg>
  );
}
