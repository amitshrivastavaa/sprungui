'use client';

import { useMemo, useState } from 'react';
import type { AgentEvent } from '../events';
import { initialRunState, reduceRun, type RunState } from './reduceRun';

/**
 * A reducer over a growing list. When the new list starts with the events of the last one, only the added
 * events are reduced; any other list is reduced from the start.
 */
export function createRunReducer(): (events: readonly AgentEvent[]) => RunState {
  let seen: readonly AgentEvent[] = [];
  let state = initialRunState;
  return (events) => {
    const extendsSeen = events.length >= seen.length && seen.every((e, i) => e === events[i]);
    state = (extendsSeen ? events.slice(seen.length) : events).reduce(reduceRun, extendsSeen ? state : initialRunState);
    // A copy, so a caller that pushes into its own array is still noticed.
    seen = events.slice();
    return state;
  };
}

/**
 * Reduces an event stream into `RunState`. Pass the events you have received so far; append new ones
 * by passing a new array. Works with any source: SSE, WebSocket, a log replay or the simulator.
 * Appending to a long run is cheap: only the new events are reduced.
 */
export function useAgentRun(events: readonly AgentEvent[]): RunState {
  const [reduce] = useState(createRunReducer);
  return useMemo(() => reduce(events), [reduce, events]);
}
