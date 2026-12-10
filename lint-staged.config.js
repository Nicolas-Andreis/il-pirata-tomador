/** Antes de cada commit: se revisa y formatea solo lo que se está commiteando. */
export default {
  '*.{ts,tsx,js,mjs}': ['eslint --max-warnings 0 --fix', 'prettier --write'],
  '*.{json,md,css,yml,yaml}': 'prettier --write --ignore-unknown',
};
