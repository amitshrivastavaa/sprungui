# Motion

Motion explains what just happened. Each surface gets one considered movement, tied to its main change.

- **Show where things went.** An answered request leaves toward its answer, and the queue moves up. A permission slides to its new column.
- **Show what is connected.** Draw the line between two pieces of work, or between an agent and a person.
- **Show time honestly.** A held button fills in real time. A countdown shows how long is left to undo.

| Use | Duration | Easing |
|---|---|---|
| Hover and press | `--cr-motion-duration-fast` | `--cr-motion-easing-standard` |
| Small changes in place | `--cr-motion-duration-base` | `--cr-motion-easing-standard` |
| Things that travel | 350 to 600 ms | `--cr-motion-easing-spring` |

- Move `transform`, `opacity` and `clip-path`. Avoid animating width, height and shadows on lists.
- Nothing loops except a sign that work is going on, and that stops when the work does.
- Never delay an answer for an animation. State changes first, the picture catches up.
- Under `prefers-reduced-motion: reduce`, jump to the end state. Keep only motion that carries information, such as the fill of a held button.
