"use client";

import React, { useId } from "react";

interface UbuntuFolderIconProps {
  size?: number;
  variant?: "group" | "project";
  accentColor?: string;
}

/**
 * Ikon folder bergaya Ubuntu Yaru (oranye hangat dengan tab belakang,
 * lembar kertas di dalam, dan emblem opsional untuk warna proyek).
 */
export function UbuntuFolderIcon({
  size = 84,
  variant = "group",
  accentColor,
}: UbuntuFolderIconProps) {
  const rawId = useId();
  const safeId = rawId.replace(/:/g, "");
  const backGradId = `ubuntu-folder-back-${safeId}`;
  const frontGradId = `ubuntu-folder-front-${safeId}`;
  const shadowId = `ubuntu-folder-shadow-${safeId}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="ubuntu-folder-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={backGradId}
          x1="48"
          y1="14"
          x2="48"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#D94B1A" />
          <stop offset="100%" stopColor="#B83B10" />
        </linearGradient>
        <linearGradient
          id={frontGradId}
          x1="48"
          y1="28"
          x2="48"
          y2="82"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F57A4E" />
          <stop offset="48%" stopColor="#E95420" />
          <stop offset="100%" stopColor="#CC4112" />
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
          fill={`url(#${backGradId})`}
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
          fill={`url(#${frontGradId})`}
        />

        {/* Highlight tepi atas tutup depan */}
        <path
          d="M16 28.6H80C82.9823 28.6 85.4 31.0177 85.4 34V35.2C85.4 31.9967 82.9823 29.6 80 29.6H16C13.0177 29.6 10.6 31.9967 10.6 35.2V34C10.6 31.0177 13.0177 28.6 16 28.6Z"
          fill="#FFFFFF"
          fillOpacity="0.32"
        />

        {/* Garis lipatan bawah halus */}
        <path
          d="M10.5 72.5C10.5 76.6421 13.8579 80 18 80H78C82.1421 80 85.5 76.6421 85.5 72.5"
          stroke="#8F2A07"
          strokeOpacity="0.35"
          strokeWidth="1"
        />

        {/* Emblem halus ala Ubuntu di tengah tutup depan */}
        {variant === "group" ? (
          <g opacity="0.24" stroke="#3D1204" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="37" y="45" width="9" height="9" rx="2" />
            <rect x="50" y="45" width="9" height="9" rx="2" />
            <rect x="37" y="58" width="9" height="9" rx="2" />
            <rect x="50" y="58" width="9" height="9" rx="2" />
          </g>
        ) : (
          <g opacity="0.24" stroke="#3D1204" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="41 49 35 55 41 61" />
            <polyline points="55 49 61 55 55 61" />
            <line x1="50" y1="47" x2="46" y2="63" />
          </g>
        )}

        {/* Badge warna proyek jika ada */}
        {accentColor ? (
          <g>
            <circle cx="75" cy="71" r="8.5" fill="#FFFFFF" />
            <circle cx="75" cy="71" r="6" fill={accentColor} />
          </g>
        ) : null}
      </g>
    </svg>
  );
}
