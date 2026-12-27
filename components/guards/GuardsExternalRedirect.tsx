'use client';

import { useEffect } from 'react';

export function GuardsExternalRedirect() {
  useEffect(() => {
    const suffix = `${window.location.search}${window.location.hash}`;
    window.location.replace(`https://guards.md/${suffix}`);
  }, []);

  return (
    <div className="mx-auto max-w-xl px-6 py-28 text-base">
      <p>
        Redirecting to{' '}
        <a href="https://guards.md/" className="font-semibold underline underline-offset-4">
          guards.md
        </a>
        ...
      </p>
    </div>
  );
}
