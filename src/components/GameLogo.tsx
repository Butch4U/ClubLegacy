import React, { useId } from 'react';

interface GameLogoProps {
  size?: number;
  className?: string;
  title?: string;
}

/**
 * Club Legacy official game logo — flat vector red & blue soccer ball meteor
 * paired with custom geometric athletic "CLUB LEGACY" wordmark.
 */
export const GameLogo: React.FC<GameLogoProps> = ({
  size = 40,
  className = '',
  title = 'Club Legacy',
}) => {
  const uid = useId().replace(/:/g, '');
  const ballClipId = `cl_ball_${uid}`;
  const centerPentClipId = `cl_pent_${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={`shrink-0 ${className}`}
    >
      <defs>
        <clipPath id={ballClipId}>
          <circle cx="334.0" cy="174.0" r="84.0" />
        </clipPath>
        <clipPath id={centerPentClipId}>
          <polygon points="200,40 460,40 460,120 200,235" />
        </clipPath>
      </defs>

      {/* Matte Deep Navy Tile */}
      <rect width="512" height="512" rx="104" fill="#0B1221" />

      {/* Flat Vector Red & Blue Meteor Speed Trails */}
      <path
        d="M 318.0 92.0 Q 194.0 96.0 62.0 184.0 L 152.0 176.0 L 94.0 222.0 Q 196.0 198.0 286.0 182.0 Z"
        fill="#0088FF"
      />
      <path
        d="M 302.0 108.0 Q 206.0 118.0 108.0 172.0 Q 198.0 148.0 284.0 142.0 Z"
        fill="#38BDF8"
      />
      <path
        d="M 358.0 256.0 Q 228.0 294.0 62.0 298.0 L 136.0 254.0 L 82.0 252.0 Q 190.0 218.0 290.0 194.0 Z"
        fill="#E11D2E"
      />
      <path
        d="M 352.0 258.0 Q 238.0 286.0 104.0 290.0 Q 226.0 266.0 326.0 232.0 Z"
        fill="#B91C1C"
      />
      <path
        d="M 274.0 174.0 Q 196.0 206.0 118.0 240.0 Q 204.0 216.0 276.0 196.0 Z"
        fill="#F8FAFC"
      />
      <path d="M 58.0 146.0 L 102.0 127.0 L 96.0 137.0 L 52.0 156.0 Z" fill="#38BDF8" />
      <path d="M 44.0 244.0 L 86.0 225.0 L 80.0 235.0 L 38.0 254.0 Z" fill="#E11D2E" />
      <path d="M 148.0 304.0 L 196.0 292.0 L 190.0 301.0 L 142.0 313.0 Z" fill="#F8FAFC" />

      {/* Knockout Halo Separating Ball From Comet Tail */}
      <circle cx="334.0" cy="174.0" r="92.0" fill="#0B1221" />

      {/* Red & Blue Soccer Ball */}
      <circle cx="334.0" cy="174.0" r="84.0" fill="#F8FAFC" />
      <g clipPath={`url(#${ballClipId})`}>
        <line x1="325.0" y1="146.4" x2="309.9" y2="99.8" stroke="#0B1221" strokeWidth="6.5" strokeLinecap="round" />
        <line x1="357.5" y1="157.0" x2="397.1" y2="128.2" stroke="#0B1221" strokeWidth="6.5" strokeLinecap="round" />
        <line x1="357.5" y1="191.0" x2="397.1" y2="219.8" stroke="#0B1221" strokeWidth="6.5" strokeLinecap="round" />
        <line x1="325.0" y1="201.6" x2="309.9" y2="248.2" stroke="#0B1221" strokeWidth="6.5" strokeLinecap="round" />
        <line x1="305.0" y1="174.0" x2="256.0" y2="174.0" stroke="#0B1221" strokeWidth="6.5" strokeLinecap="round" />
        <polygon
          points="335.0,83.2 324.5,115.7 290.4,115.7 279.8,83.2 307.4,63.2"
          fill="#0088FF"
          stroke="#0B1221"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <polygon
          points="420.6,146.9 386.5,146.9 376.0,114.5 403.6,94.5 431.2,114.5"
          fill="#0088FF"
          stroke="#0B1221"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <polygon
          points="386.5,248.0 376.0,215.6 403.6,195.5 431.2,215.6 420.6,248.0"
          fill="#E11D2E"
          stroke="#0B1221"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <polygon
          points="279.8,246.8 307.4,226.8 335.0,246.8 324.5,279.3 290.4,279.3"
          fill="#E11D2E"
          stroke="#0B1221"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <polygon
          points="248.0,145.0 275.6,165.0 265.0,197.5 231.0,197.5 220.4,165.0"
          fill="#0088FF"
          stroke="#0B1221"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <polygon points="325.0,146.4 357.5,157.0 357.5,191.0 325.0,201.6 305.0,174.0" fill="#E11D2E" />
        <polygon
          points="325.0,146.4 357.5,157.0 357.5,191.0 325.0,201.6 305.0,174.0"
          fill="#0088FF"
          clipPath={`url(#${centerPentClipId})`}
        />
        <polygon
          points="325.0,146.4 357.5,157.0 357.5,191.0 325.0,201.6 305.0,174.0"
          fill="none"
          stroke="#0B1221"
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
      </g>
      <circle cx="334.0" cy="174.0" r="84.0" fill="none" stroke="#0B1221" strokeWidth="6.5" />

      {/* Custom Geometric Athletic "CLUB LEGACY" Wordmark */}
      <polygon points="74.0,344.0 143.0,344.0 137.0,352.0 68.0,352.0" fill="#0088FF" />
      <polygon points="375.0,344.0 444.0,344.0 438.0,352.0 369.0,352.0" fill="#E11D2E" />
      <g fill="#F8FAFC">
        <polygon points="197.0,324.0 165.8,324.0 159.0,330.8 159.0,365.2 165.8,372.0 197.0,372.0 197.0,361.5 171.9,361.5 169.5,359.1 169.5,336.9 171.9,334.5 197.0,334.5" />
        <polygon points="211.0,324.0 221.5,324.0 221.5,361.5 249.0,361.5 244.2,372.0 211.0,372.0" />
        <polygon points="263.0,324.0 273.5,324.0 273.5,359.5 275.5,361.5 288.5,361.5 290.5,359.5 290.5,324.0 301.0,324.0 301.0,365.2 294.2,372.0 269.8,372.0 263.0,365.2" />
        <polygon points="315.0,324.0 325.5,324.0 325.5,372.0 315.0,372.0" />
        <polygon points="325.0,324.0 346.2,324.0 351.5,330.8 351.5,344.9 347.5,348.0 325.0,348.0 325.0,343.6 341.0,343.6 341.0,332.8 325.0,332.8" />
        <polygon points="325.0,344.0 348.2,344.0 353.0,351.8 353.0,365.2 346.2,372.0 325.0,372.0 325.0,363.2 342.5,363.2 342.5,352.4 325.0,352.4" />
        <polygon points="82.5,386.0 95.0,386.0 95.0,435.5 129.5,435.5 123.8,448.0 82.5,448.0" />
        <polygon points="142.5,386.0 189.5,386.0 189.5,398.5 155.0,398.5 155.0,411.0 182.9,411.0 182.9,423.0 155.0,423.0 155.0,435.5 189.5,435.5 189.5,448.0 142.5,448.0" />
        <polygon points="249.5,386.0 210.6,386.0 202.5,394.1 202.5,439.9 210.6,448.0 245.4,448.0 249.5,443.9 249.5,418.2 225.1,418.2 225.1,429.7 237.0,429.7 237.0,435.5 217.4,435.5 215.0,433.1 215.0,400.9 217.4,398.5 249.5,398.5" />
        <polygon points="278.5,386.0 286.0,386.0 275.6,448.0 262.5,448.0" />
        <polygon points="286.0,386.0 293.5,386.0 309.5,448.0 296.4,448.0" />
        <polygon points="278.5,386.0 293.5,386.0 294.5,398.5 277.5,398.5" />
        <polygon points="271.9,423.2 300.1,423.2 302.0,434.7 270.0,434.7" />
        <polygon points="369.5,386.0 330.6,386.0 322.5,394.1 322.5,439.9 330.6,448.0 369.5,448.0 369.5,435.5 337.8,435.5 335.0,432.7 335.0,401.3 337.8,398.5 369.5,398.5" />
        <polygon points="382.5,386.0 396.5,386.0 406.0,415.1 415.5,386.0 429.5,386.0 412.5,422.6 412.5,448.0 399.5,448.0 399.5,422.6" />
      </g>
      <polygon points="104.0,460.0 260.0,460.0 252.0,471.0 96.0,471.0" fill="#0088FF" />
      <polygon points="268.0,460.0 416.0,460.0 408.0,471.0 260.0,471.0" fill="#E11D2E" />
    </svg>
  );
};
