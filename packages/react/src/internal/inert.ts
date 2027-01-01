import { version } from 'react';

const asText = parseInt(version, 10) < 19;

/** The `inert` attribute, to spread. React 18 drops it as a boolean and needs an empty text; React 19 is the reverse. */
export const inert = (on: boolean) => ({ inert: asText ? ((on ? '' : undefined) as unknown as boolean) : on });
