import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import App from './App';

test('renders the welcome page without an API or browser dependency', () => {
  const html = renderToStaticMarkup(<App />);
  expect(html).toContain('<main');
  expect(html).toMatch(/<h1[^>]*>Welcome to MDB<\/h1>/);
});
