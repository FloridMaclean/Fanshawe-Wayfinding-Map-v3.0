import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

export const BuildingIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4M9 7h1m-1 4h1m4-4h1m-1 4h1"
    />
  </svg>
);

export const FloorIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
    />
  </svg>
);

export const SearchIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
    />
  </svg>
);

export const WashroomIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    viewBox="6 6 36.6 36.6"
  >
    <path d="M30.74,24.95c0,.89-2.91,1.6-6.5,1.6s-6.5-.72-6.5-1.6,2.91-1.61,6.5-1.61,6.5.72,6.5,1.61" />
    <path d="M33.15,10.74H15.34c-.27,0-.49.22-.49.49v10.44c0,.27.22.49.49.49h17.81c.27,0,.48-.22.48-.49v-10.44c0-.27-.22-.49-.48-.49ZM19.15,14.1c-.54,0-.98-.44-.98-.98,0-.08.03-.15.05-.23h-1.52c-.21,0-.38-.17-.38-.38s.17-.38.38-.38h2.46c.05,0,.1,0,.15.03.47.07.84.46.84.95,0,.54-.44.98-.98.98Z" />
    <path d="M33.5,9.15c-.09-.05-1.89-.96-1.89-.96h-14.74s-1.79.92-1.89.96c-.09.05-.14.14-.14.39s.22.52.49.52h17.82c.27,0,.49-.27.49-.52s-.05-.34-.14-.39Z" />
    <path d="M31.97,26.52c-1.55.93-4.42,1.56-7.71,1.56h-.04c-3.29,0-6.17-.63-7.71-1.56-.59-.36-1.21-.54-1.21-.21,0,.22,0,.44.03.66.38,4.06,4.21,7.24,8.89,7.24h.04c4.68,0,8.51-3.19,8.89-7.24.02-.22.03-.44.03-.66,0-.33-.62-.15-1.21.21Z" />
    <path d="M29.05,34.08c0-.11-.03-.2-.09-.28-1.37.76-2.98,1.2-4.71,1.2-1.73,0-3.34-.44-4.71-1.2-.06.08-.09.18-.09.28l-.68,5.85c0,.27.22.49.49.49h10c.27,0,.49-.22.49-.49l-.68-5.85Z" />
  </svg>
);

export const RoomIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z"
    />
  </svg>
);

export const AmenityIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M18.364 5.636l-3.536 3.536m0 0a9 9 0 10-12.728 0l3.536 3.536m9.192-3.536L12 12m0 0l-3.536-3.536M12 12v9"
    />
  </svg>
);

export const ElevatorIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    viewBox="7 7 35 35"
  >
    <path d="M35.43,40.47H12.85c-1.13,0-2.04-.93-2.04-2.07v-17.67c0-1.14.92-2.07,2.04-2.07h22.58c1.12,0,2.04.93,2.04,2.07v17.67c0,1.14-.92,2.07-2.04,2.07ZM12.85,19.88c-.45,0-.81.38-.81.84v17.67c0,.46.36.84.81.84h22.58c.44,0,.81-.38.81-.84v-17.67c0-.46-.36-.84-.81-.84H12.85Z" />
    <rect x="18.93" y="8.65" width="1.4" height="7.42" />
    <path d="M16.27,12.58l-.75-.75,3.44-3.44c.28-.27.72-.28,1,0l3.44,3.44-.75.75-3.19-3.19-3.19,3.19Z" />
    <rect x="28.29" y="8.65" width="1.4" height="7.42" />
    <path d="M28.82,16.53c-.18,0-.36-.07-.5-.21l-3.44-3.44.75-.75,3.19,3.19,3.19-3.19.75.75-3.44,3.44c-.14.14-.32.21-.5.21Z" />
    <circle cx="20" cy="24.5" r="2.1" />
    <path d="M17.5 28h5v5.5h-1.2v4.5h-2.6v-4.5h-1.2V28z" />
    <circle cx="28.5" cy="24.5" r="2.1" />
    <path d="M26 28h5v5.5h-1.2v4.5h-2.6v-4.5H26V28z" />
  </svg>
);

export const StairsIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    viewBox="7 8 35 33"
  >
    <path d="M40.5,11.21v2.6h-6.08v6.08h-6.08v6.08h-6.08v6.08h-6.08v6.08h-7.87v-2.6h6.08v-6.08h6.08v-6.08h6.08v-6.08h6.08v-6.08h7.88Z" />
  </svg>
);

export const WaterIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z"
    />
  </svg>
);

export const LocationPinIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M17.657 16.657L12 22.343l-5.657-5.657a8 8 0 1111.314 0z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
    />
  </svg>
);

export const ClearIcon: React.FC<IconProps> = ({ className = 'w-3.5 h-3.5', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M6 18L18 6M6 6l12 12"
    />
  </svg>
);

export const InfoIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <circle cx="12" cy="12" r="9" strokeWidth={1.8} />
    <path strokeLinecap="round" strokeWidth={1.8} d="M12 8h.01M12 11v5" />
  </svg>
);

export const BookIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
    />
  </svg>
);

export const GlassesIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <circle cx="7" cy="14" r="3" strokeWidth="1.8" />
    <circle cx="17" cy="14" r="3" strokeWidth="1.8" />
    <path strokeLinecap="round" strokeWidth={1.8} d="M10 14h4M4 14L6 8h12l2 6" />
  </svg>
);

export const GraduationCapIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l6.16-3.422A12.083 12.083 0 0118 20.118M6 10.6V16a6 6 0 0012 0v-5.4" />
  </svg>
);

export const ParkingIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <circle cx="12" cy="12" r="9" strokeWidth="1.8" />
    <path strokeLinecap="round" strokeWidth={1.8} d="M9 16V8h3.5a2.5 2.5 0 010 5H9" />
  </svg>
);

export const UtensilsIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      d="M12 3v18M17 4v6a3 3 0 01-3 3M17 13v8M7 4v5a2 2 0 002 2h0a2 2 0 002-2V4M9 11v10"
    />
  </svg>
);

export const StudyLabIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <rect x="3" y="4" width="18" height="12" rx="2" strokeWidth={1.8} />
    <path strokeLinecap="round" strokeWidth={1.8} d="M2 20h20M9 16v4M15 16v4" />
  </svg>
);

export const StudentServicesIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

export const WheelchairIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <circle cx="12" cy="4" r="2" strokeWidth={1.8} />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      d="M12 6v6l4 2m-4-2H7v4l4 4"
    />
    <circle cx="10" cy="17" r="4" strokeWidth={1.8} />
  </svg>
);

export const SwapArrowsIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
    />
  </svg>
);

export const WalkingIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <circle cx="13" cy="4" r="2" strokeWidth={1.8} />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      d="M13 6l-3 4-2-1.5M10 10l-2 9M10 10l4 3 2 7M14 13l3-4"
    />
  </svg>
);

export const ShareIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
    />
  </svg>
);

export const DotsMenuIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    viewBox="0 0 24 24"
  >
    <circle cx="5" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </svg>
);

export const ArrowLeftIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M10 19l-7-7m0 0l7-7m-7 7h18"
    />
  </svg>
);

export const ArrowRightIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M14 5l7 7m0 0l-7 7m7-7H3"
    />
  </svg>
);

export const TurnRightIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2.2}
      d="M9 18V9a3 3 0 013-3h7m-3-3l3 3-3 3"
    />
  </svg>
);

export const TurnLeftIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2.2}
      d="M15 18V9a3 3 0 00-3-3H5m3-3L5 6l3 3"
    />
  </svg>
);

export const TurnSlightLeftIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2.2}
      d="M14 18l-4-9m0 0H6m4 0V4"
    />
  </svg>
);

export const TurnSlightRightIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2.2}
      d="M10 18l4-9m0 0h4m-4 0V4"
    />
  </svg>
);


export const FrameLocationIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <rect x="3" y="3" width="18" height="18" rx="4" strokeWidth="1.8" />
    <circle cx="8" cy="8" r="1.5" strokeWidth="1.8" />
    <rect x="12" y="11" width="5" height="5" strokeWidth="1.8" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2.5}
      d="M5 13l4 4L19 7"
    />
  </svg>
);

export const CopyIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
    />
  </svg>
);

export const QrCodeIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
      d="M12 4v1m0 4v1m0 4v1m0 4v1M4 12h1m4 0h1m4 0h1m4 0h1M3 3h6v6H3V3zm12 0h6v6h-6V3zm0 12h6v6h-6v-6zM3 15h6v6H3v-6z"
    />
  </svg>
);

export const DotsHorizontalIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    viewBox="0 0 24 24"
  >
    <circle cx="5" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="19" cy="12" r="2" />
  </svg>
);

export const RestartIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
    />
  </svg>
);

export const BusStopIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="currentColor"
    viewBox="8 6 33 37"
  >
    <path d="M32.13,37.09v2.26c0,1.04.85,1.89,1.89,1.89s1.89-.84,1.89-1.89c0-.58-.03-2.26-.03-2.26h2.49v-13.37s-.69-6.77-.97-9.46c-.32-3-1.01-3.87-3.12-4.87-3.03-1.43-6.41-2.02-9.98-2.02s-6.95.59-9.98,2.02c-2.11.99-2.8,1.87-3.11,4.87-.28,2.69-.97,9.46-.97,9.46v13.37h2.49s-.03,1.68-.03,2.26c0,1.04.84,1.89,1.89,1.89s1.89-.84,1.89-1.89v-2.26h15.65ZM12.71,30.79c0-1.04.84-1.88,1.88-1.88s1.88.84,1.88,1.88-.84,1.88-1.88,1.88-1.88-.84-1.88-1.88ZM32.14,30.79c0-1.04.84-1.88,1.88-1.88s1.88.84,1.88,1.88-.84,1.88-1.88,1.88-1.88-.84-1.88-1.88ZM18.5,11.62c-.47,0-.86-.38-.86-.86s.38-.86.86-.86h11.68c.48,0,.86.38.86.86s-.38.86-.86.86h-11.68ZM14.02,23.82c-.77,0-1.34-.62-1.28-1.38.22-3.01.4-4.71.76-7.72.08-.64.63-1.11,1.47-1.11h18.69c.83,0,1.39.51,1.47,1.16.41,3.18.55,4.58.77,7.66.06.87-.53,1.39-1.2,1.39H14.02Z" />
  </svg>
);

export const BikeParkingIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <circle cx="5.5" cy="17.5" r="3.5" strokeWidth={2} />
    <circle cx="18.5" cy="17.5" r="3.5" strokeWidth={2} />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M15 6a1 1 0 100-2 1 1 0 000 2zm-3 11.5V14l-3-3 4-3 2 3h2"
    />
  </svg>
);

export const CompassIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <circle cx="12" cy="12" r="9" strokeWidth={1.8} />
    <polygon points="12,5 14.5,12 12,11 9.5,12" fill="#e1251b" stroke="none" />
    <polygon points="12,19 14.5,12 12,13 9.5,12" fill="currentColor" stroke="none" opacity={0.45} />
  </svg>
);

export const MyLocationIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <circle cx="12" cy="12" r="3.2" fill="currentColor" />
    <circle cx="12" cy="12" r="7.5" strokeWidth={2} />
    <path strokeLinecap="round" strokeWidth={2} d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22" />
  </svg>
);

export const CrosshairPickIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', size }) => (
  <svg
    className={className}
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 21s-6-5.2-6-10a6 6 0 1112 0c0 4.8-6 10-6 10z"
    />
    <circle cx="12" cy="11" r="2" strokeWidth={2} />
  </svg>
);




