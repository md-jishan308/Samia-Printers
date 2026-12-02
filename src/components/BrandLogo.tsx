import { useState } from 'react';
import { BUSINESS_NAME, DEFAULT_BRAND_LOGO } from '../data/printCatalog';

interface BrandLogoProps {
  src?: string;
  alt?: string;
  className?: string;
}

export function BrandLogo({
  src,
  alt = `${BUSINESS_NAME} Logo`,
  className = 'h-9 w-auto',
}: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = !failed && src ? src : DEFAULT_BRAND_LOGO;

  return (
    <span className="inline-flex shrink-0 items-center justify-center">
      <img
        src={resolvedSrc}
        alt={alt}
        width={1659}
        height={739}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`object-contain ${className}`}
      />
    </span>
  );
}
