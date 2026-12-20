// Strich-Icons in der Machart der Track-Zeichen: 1,5er Strich, currentColor.
// 24er Raster, runde Enden.
// Stehen immer neben einem Wort und sind deshalb für Screenreader verborgen.
const PATHS = {
  copy: <path d="M9 9h10v10H9zM5 15V5h10" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  cross: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  'chevron-down': <path d="M6 9.5l6 6 6-6" />,
  'chevron-left': <path d="M14.5 6l-6 6 6 6" />,
  'chevron-right': <path d="M9.5 6l6 6-6 6" />,
  retry: <path d="M19 12a7 7 0 1 1-2.05-4.95M19 4.5v3.5h-3.5" />,
  home: <path d="M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5" />,
  path: (
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16" />
    </>
  ),
  cards: (
    <>
      <rect x="4" y="8" width="13" height="12" rx="2" />
      <path d="M8 4.5h9.5A2.5 2.5 0 0 1 20 7v9" />
    </>
  ),
  note: <path d="M6 4h9l3 3v13H6zM9 11h6M9 15h4" />,
  pencil: <path d="M5 19l1-4L16 5l3 3L9 18zM14 7l3 3" />,
  bell: <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2 2 0 0 0 4 0" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4 4" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  external: <path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4" />,
  // Seitenleiste einklappen; ausgeklappt zeigt der Pfeil nach links.
  panel: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <path d="M9.5 5v14M15.5 10l-2 2 2 2" />
    </>
  ),
  server: (
    <>
      <rect x="4" y="4.5" width="16" height="6.5" rx="1.5" />
      <rect x="4" y="13" width="16" height="6.5" rx="1.5" />
      <path d="M7.5 7.75h.01M7.5 16.25h.01" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l2.5 2.5" />
    </>
  ),
  box: <path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" />,
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  trash: <path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 10.5v6M13.5 10.5v6" />,
  // Zahnrad (Einstellungen): acht Zähne, Nabe in der Mitte.
  settings: (
    <>
      <path d="M18.38 10.29L20.34 10.38L20.34 13.62L18.38 13.71L17.72 15.3L19.05 16.75L16.75 19.05L15.3 17.72L13.71 18.38L13.62 20.34L10.38 20.34L10.29 18.38L8.7 17.72L7.25 19.05L4.95 16.75L6.28 15.3L5.62 13.71L3.66 13.62L3.66 10.38L5.62 10.29L6.28 8.7L4.95 7.25L7.25 4.95L8.7 6.28L10.29 5.62L10.38 3.66L13.62 3.66L13.71 5.62L15.3 6.28L16.75 4.95L19.05 7.25L17.72 8.7Z" />
      <circle cx="12" cy="12" r="2.75" />
    </>
  ),
  download: <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14" />,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
};

export type IconName = keyof typeof PATHS;

export function isIconName(name: string): name is IconName {
  return Object.hasOwn(PATHS, name);
}

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
