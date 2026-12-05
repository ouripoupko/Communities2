import React from 'react';

// The app's logo, from public/: the mark (the hexagon) and the wordmark.
// The SVGs colour the wordmark for the system's light or dark theme.
const base = import.meta.env.BASE_URL;
const LOGO = `${base}communities-logo.svg`;
const MARK = `${base}communities-mark.svg`;

interface LogoProps {
  /** Its height, in CSS units. The width follows. */
  height: string;
  /** On narrow screens (up to this width, a media query), show the mark alone. */
  markOnlyBelow?: string;
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ height, markOnlyBelow, className }) => (
  <picture className={className}>
    {markOnlyBelow && <source media={`(max-width: ${markOnlyBelow})`} srcSet={MARK} />}
    <img src={LOGO} alt="Communities" style={{ height, width: 'auto', display: 'block' }} />
  </picture>
);

export default Logo;
