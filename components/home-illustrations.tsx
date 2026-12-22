/**
 * Flat editorial duotone illustrations (Slate #334155 + Cobalt #1D4ED8)
 * tailored to the Visit and Return workflows.
 */

export function VisitIllustration() {
  return (
    <svg
      viewBox="0 0 560 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Ilustrasi flat perlengkapan Kit Digital siap dibawa untuk Visit"
      className="h-full w-full"
    >
      <rect width="560" height="320" fill="#EFF6FF" />

      {/* Ground line */}
      <line
        x1="64"
        y1="264"
        x2="496"
        y2="264"
        stroke="#BFDBFE"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Checklist & Signature card behind right */}
      <rect
        x="324"
        y="64"
        width="148"
        height="182"
        rx="14"
        fill="#FFFFFF"
        stroke="#334155"
        strokeWidth="1.6"
      />
      <rect x="344" y="88" width="66" height="8" rx="4" fill="#1D4ED8" />
      <rect x="344" y="106" width="96" height="6" rx="3" fill="#CBD5E1" />

      {/* Checklist rows */}
      <rect
        x="344"
        y="128"
        width="16"
        height="16"
        rx="4"
        fill="#1D4ED8"
        stroke="#334155"
        strokeWidth="1.5"
      />
      <path
        d="M348.5 136L351 138.5L356 133.5"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="370" y="132" width="76" height="8" rx="4" fill="#E2E8F0" />

      <rect
        x="344"
        y="156"
        width="16"
        height="16"
        rx="4"
        fill="#1D4ED8"
        stroke="#334155"
        strokeWidth="1.5"
      />
      <path
        d="M348.5 164L351 166.5L356 161.5"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="370" y="160" width="60" height="8" rx="4" fill="#E2E8F0" />

      {/* Signature squiggle */}
      <path
        d="M346 218C354 202 364 202 368 214C372 224 382 204 392 212C402 220 412 208 424 214C432 218 438 216 446 212"
        stroke="#1D4ED8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="344"
        y1="228"
        x2="448"
        y2="228"
        stroke="#CBD5E1"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Main Travel Kit Bag */}
      <rect
        x="110"
        y="108"
        width="196"
        height="144"
        rx="20"
        fill="#FFFFFF"
        stroke="#334155"
        strokeWidth="1.6"
      />
      {/* Bag handle */}
      <path
        d="M174 108V92C174 84.268 180.268 78 188 78H228C235.732 78 242 84.268 242 92V108"
        stroke="#334155"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Top flap accent */}
      <path
        d="M112 152H304"
        stroke="#334155"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <rect x="190" y="142" width="36" height="20" rx="6" fill="#1D4ED8" stroke="#334155" strokeWidth="1.6" />

      {/* Gear badges inside/beside bag: Camera + Battery */}
      <rect
        x="132"
        y="174"
        width="74"
        height="54"
        rx="10"
        fill="#DBEAFE"
        stroke="#334155"
        strokeWidth="1.6"
      />
      <circle
        cx="169"
        cy="201"
        r="14"
        fill="#FFFFFF"
        stroke="#334155"
        strokeWidth="1.6"
      />
      <circle cx="169" cy="201" r="6" fill="#1D4ED8" />
      <rect x="144" y="166" width="22" height="8" rx="3" fill="#334155" />

      {/* Full Battery Pack */}
      <rect
        x="222"
        y="174"
        width="62"
        height="54"
        rx="10"
        fill="#FFFFFF"
        stroke="#334155"
        strokeWidth="1.6"
      />
      <rect x="243" y="166" width="20" height="8" rx="3" fill="#334155" />
      <rect x="232" y="185" width="42" height="9" rx="3" fill="#15803D" />
      <rect x="232" y="198" width="42" height="9" rx="3" fill="#15803D" />
      <rect x="232" y="211" width="42" height="9" rx="3" fill="#15803D" />

      {/* Floating directional arrow accent */}
      <circle
        cx="94"
        cy="86"
        r="18"
        fill="#1D4ED8"
        stroke="#334155"
        strokeWidth="1.6"
      />
      <path
        d="M87 86H101M101 86L95.5 80.5M101 86L95.5 91.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ReturnIllustration() {
  return (
    <svg
      viewBox="0 0 460 210"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Ilustrasi flat pengembalian dan pengecekan baterai penuh Kit Digital"
      className="h-full w-full"
    >
      <rect width="460" height="210" fill="#F1F5F9" />

      {/* Ground line */}
      <line
        x1="48"
        y1="176"
        x2="412"
        y2="176"
        stroke="#CBD5E1"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Check-in Tray */}
      <rect
        x="86"
        y="112"
        width="288"
        height="54"
        rx="14"
        fill="#FFFFFF"
        stroke="#334155"
        strokeWidth="1.6"
      />

      {/* Camera inside tray */}
      <rect
        x="110"
        y="66"
        width="82"
        height="56"
        rx="10"
        fill="#FFFFFF"
        stroke="#334155"
        strokeWidth="1.6"
      />
      <rect x="128" y="57" width="26" height="9" rx="3" fill="#334155" />
      <circle
        cx="151"
        cy="94"
        r="15"
        fill="#DBEAFE"
        stroke="#334155"
        strokeWidth="1.6"
      />
      <circle cx="151" cy="94" r="6" fill="#1D4ED8" />

      {/* Charging Dock + Charged Battery */}
      <rect
        x="212"
        y="60"
        width="74"
        height="62"
        rx="10"
        fill="#FFFFFF"
        stroke="#334155"
        strokeWidth="1.6"
      />
      <rect x="237" y="51" width="24" height="9" rx="3" fill="#334155" />
      <rect x="224" y="72" width="50" height="10" rx="3" fill="#15803D" />
      <rect x="224" y="86" width="50" height="10" rx="3" fill="#15803D" />
      <rect x="224" y="100" width="50" height="10" rx="3" fill="#15803D" />

      {/* Verified Return Badge */}
      <circle
        cx="336"
        cy="84"
        r="28"
        fill="#15803D"
        stroke="#334155"
        strokeWidth="1.6"
      />
      <path
        d="M324 84L332 92L348 76"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Return loop arc */}
      <path
        d="M114 42C140 24 186 24 214 38"
        stroke="#1D4ED8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="5 5"
      />
      <path
        d="M118 32L112 43L124 44"
        stroke="#1D4ED8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
