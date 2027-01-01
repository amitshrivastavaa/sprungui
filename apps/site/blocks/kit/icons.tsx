import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;
const icon = (children: ReactNode) =>
  function Icon(props: IconProps) {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
        {children}
      </svg>
    );
  };

export const Check = icon(<path d="M3 8.5l3 3 7-7" />);
export const Cross = icon(<path d="M4 4l8 8M12 4l-8 8" />);
export const Play = icon(<path d="M5 3.5v9l7.5-4.5z" fill="currentColor" />);
export const Pause = icon(<path d="M5.5 3.5v9M10.5 3.5v9" strokeWidth="2.2" />);
export const Shield = icon(<path d="M8 1.5l5 2v4c0 3.3-2.2 5.8-5 7-2.8-1.2-5-3.7-5-7v-4z" />);
export const Undo = icon(<path d="M3 6h6.5a3.5 3.5 0 0 1 0 7H6M3 6l3-3M3 6l3 3" />);
export const Next = icon(<path d="M6 4l4 4-4 4" />);
export const Alert = icon(<path d="M8 2l6.5 11.5h-13zM8 6.5v3M8 11.5v.01" />);
export const Terminal = icon(<path d="M3 4.5l3.5 3.5L3 11.5M8.5 12H13" />);
export const File = icon(<path d="M9.5 2H4.5A1 1 0 0 0 3.5 3v10a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V5zM9.5 2v3h3" />);
export const Clock = icon(<path d="M8 4.5V8l2.5 1.5M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0z" />);
export const Hand = icon(<path d="M5 8V4a1 1 0 0 1 2 0v3-4.5a1 1 0 0 1 2 0V7 3.5a1 1 0 0 1 2 0V8 5.5a1 1 0 0 1 2 0V10a4 4 0 0 1-4 4H8.5a4 4 0 0 1-3.300-1.700L3 9.200c-.6-1 .6-1.900 1.300-1.200z" />);
