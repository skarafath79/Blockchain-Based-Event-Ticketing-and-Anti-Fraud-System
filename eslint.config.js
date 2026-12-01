import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', 'frontend/**/*', 'backend/**/*', 'contracts/**/*', 'scripts/**/*', 'shared/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
