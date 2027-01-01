import { expect, test } from 'vitest';
import { textHistory } from './textHistory';

test('steps of a text go back and forth, with the caret where it was', () => {
  const root = document.body.appendChild(document.createElement('div'));
  const history = textHistory();
  const change = (html: string, kind = '') => {
    history.before(root);
    root.innerHTML = html;
    getSelection()?.collapse(root.querySelector('p, li')!.firstChild, 1);
    history.add(root, kind);
  };
  root.innerHTML = '<p>Read this</p>';
  history.begin(root);
  getSelection()?.collapse(root.querySelector('p')!.firstChild, 4);
  change('<ol><li>Read this</li></ol>');
  // Letters typed in one go are one step.
  change('<ol><li>Read this!</li></ol>', 'type');
  change('<ol><li>Read this!!</li></ol>', 'type');

  expect(history.go(root, -1)).toBe(true);
  expect(root.innerHTML).toBe('<ol><li>Read this</li></ol>');
  expect(history.go(root, -1)).toBe(true);
  expect(root.innerHTML).toBe('<p>Read this</p>');
  expect(getSelection()?.anchorOffset).toBe(4);
  expect(history.go(root, -1)).toBe(false);
  history.go(root, 1);
  history.go(root, 1);
  expect(root.innerHTML).toBe('<ol><li>Read this!!</li></ol>');
  expect(history.go(root, 1)).toBe(false);
  root.remove();
});
