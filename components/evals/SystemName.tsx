import { Fragment } from 'react';

/**
 * Renders a project name with a wrap point after each slash, so `owner/name`
 * takes two lines on a phone and the score column stays on the screen.
 */
export function SystemName({ name }: { name: string }) {
  return (
    <>
      {name.split('/').map((part, index) => (
        <Fragment key={index}>
          {index > 0 && (
            <>
              /<wbr />
            </>
          )}
          {part}
        </Fragment>
      ))}
    </>
  );
}
