import React from 'react';
import Svg, { Path, Line, Rect } from 'react-native-svg';

interface OutlineKingIconProps {
  size?: number;
  color?: string;
}

export const OutlineKingIcon: React.FC<OutlineKingIconProps> = ({
  size = 64,
  color = '#FFFFFF',
}) => {
  return (
    <Svg width={size} height={size * 1.25} viewBox="0 0 64 80" fill="none">
      {/* Cross */}
      <Line x1="32" y1="6" x2="32" y2="18" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
      <Line x1="26" y1="12" x2="38" y2="12" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
      {/* Crown */}
      <Path
        d="M21 25C21 20.5 25.5 18 32 18C38.5 18 43 20.5 43 25C43 27.5 41.2 29.5 39 30.8L41 35H23L25 30.8C22.8 29.5 21 27.5 21 25Z"
        stroke={color}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Neck & Body */}
      <Path
        d="M24 35L21 57H43L40 35"
        stroke={color}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Collar */}
      <Line x1="22" y1="39" x2="42" y2="39" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
      {/* Base */}
      <Rect
        x="16"
        y="57"
        width="32"
        height="6"
        rx="3"
        stroke={color}
        strokeWidth="3.2"
      />
      <Rect
        x="12"
        y="63"
        width="40"
        height="7"
        rx="3.5"
        stroke={color}
        strokeWidth="3.2"
      />
    </Svg>
  );
};
