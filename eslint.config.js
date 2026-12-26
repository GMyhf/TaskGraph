export default [
  {
    files: ['**/*.{js,cjs}'],
    rules: {
      'no-unreachable': 'error',
      'no-dupe-keys': 'error',
      'no-duplicate-case': 'error',
      'no-constant-binary-expression': 'error',
      'no-fallthrough': 'error',
    },
  },
]
