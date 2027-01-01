'use client';

import { useId } from 'react';
import type { FieldControlProps } from './form.segments';
import { AlertIcon } from './icons';
import '../molecules/Field/Field.css';
import './form.problem.css';

/**
 * What a control found wrong with its own answer, in words. In a `Field` they stand under the control, elsewhere only
 * screen readers get them. An `error` of the `Field` goes before them.
 */
export function useProblem({ 'aria-describedby': describedBy, 'aria-invalid': given, ...rest }: Pick<FieldControlProps, 'aria-describedby' | 'aria-invalid'>, problem: string | undefined) {
  const id = useId();
  const said = given === undefined ? problem : undefined;
  return {
    aria: { ...rest, 'aria-invalid': given ?? (said ? true : undefined), 'aria-describedby': [said && id, describedBy].filter(Boolean).join(' ') || undefined },
    note: said && (
      <span id={id} role="status" className="cr-field__error cr-problem">
        <AlertIcon />
        {said}
      </span>
    ),
  };
}
