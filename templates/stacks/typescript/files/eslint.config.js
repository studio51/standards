// Studio51 · typescript: ESLint flat config.
//
// Prettier (.prettierrc.json) owns formatting. ESLint owns the TypeScript Code
// Standard: its limits, unused code, and the "breathing" layout Prettier keeps
// but never inserts.
import js from '@eslint/js';
import globals from 'globals';
import ts from 'typescript-eslint';

// Whether a statement is "setup": work that prepares state rather than the
// value a function produces. A run of these stays tight (mirrors the Ruby cop
// leaving an `initialize`/constructor's parallel assignments unseparated).
function isSetup(node) {
  if (!node) return false;
  if (node.type === 'VariableDeclaration') return true;

  return node.type === 'ExpressionStatement' && node.expression.type === 'AssignmentExpression';
}

// Studio51 house rules, defined inline so no plugin needs installing.
const studio51 = {
  meta: {
    name: 'eslint-plugin-studio51',
    version: '0.1.0',
  },
  rules: {
    // Let a multi-statement function breathe: an empty line before its final
    // expression, unless that final line and the one above it are both setup
    // (parallel assignments produce no value to separate). A comment line above
    // already counts as breathing room.
    'empty-line-before-trailing-expression': {
      meta: {
        type: 'layout',
        fixable: 'whitespace',
        schema: [],
        messages: {
          breathe: 'Let the function breathe: add an empty line before its final expression.',
        },
      },
      create(context) {
        const sourceCode = context.sourceCode ?? context.getSourceCode();

        function check(block) {
          const stmts = block.body;

          if (stmts.length < 2) return;

          const last = stmts[stmts.length - 1];
          const prev = stmts[stmts.length - 2];

          if (isSetup(last) && isSetup(prev)) return;

          // Separate only when directly adjacent (gap of one line). A gap of 0
          // means they share a line; a gap of 2+ means a blank line, or a
          // comment, which the Ruby cop counts as breathing, already sits there.
          if (last.loc.start.line - prev.loc.end.line !== 1) return;

          const firstToken = sourceCode.getFirstToken(last);

          context.report({
            node: last,
            messageId: 'breathe',
            fix(fixer) {
              return fixer.insertTextBefore(firstToken, '\n');
            },
          });
        }

        function visit(fn) {
          if (fn.body && fn.body.type === 'BlockStatement') check(fn.body);
        }

        return {
          FunctionDeclaration: visit,
          FunctionExpression: visit,
          ArrowFunctionExpression: visit,
        };
      },
    },
    // One property to a line, once an object has more to say than a few names.
    // Prettier keeps an object open when its first property is on a new line,
    // so that line break is all this has to add.
    'expanded-objects': {
      meta: {
        type: 'layout',
        fixable: 'whitespace',
        schema: [],
        messages: { expand: 'Give each property of this object its own line.' },
      },
      create(context) {
        const sourceCode = context.sourceCode ?? context.getSourceCode();
        const isObject = (node) => node.type === 'ObjectExpression' && node.properties.length > 0;

        // `{ name, size }` and `{ recursive: true }` read fine on one line. Two
        // written-out values, or an object inside another, do not.
        function needsRoom({ properties }) {
          const written = properties.filter((each) => each.type === 'Property' && !each.shorthand);

          return written.length > 1 || written.some(({ value }) => isObject(value));
        }

        return {
          ObjectExpression(node) {
            const brace = sourceCode.getFirstToken(node);
            const first = sourceCode.getTokenAfter(brace, { includeComments: true });

            if (!needsRoom(node) || first.loc.start.line > brace.loc.end.line) return;

            context.report({
              node,
              messageId: 'expand',
              fix(fixer) {
                return fixer.insertTextAfter(brace, '\n');
              },
            });
          },
        };
      },
    },
  },
};

export default [
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
    plugins: { studio51 },
    rules: {
      // The Code Standard's limits. Reaching one means split, not squeeze.
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-lines': [
        'error',
        {
          max: 250,
          skipBlankLines: true,
          skipComments: true,
        },
      ],
      'max-lines-per-function': [
        'error',
        {
          max: 40,
          skipBlankLines: true,
          skipComments: true,
        },
      ],
      'max-params': ['error', 4],

      curly: ['error', 'multi-line'], // braces, unless it all fits on one line
      eqeqeq: 'error',
      'no-unused-vars': 'off', // the next one knows about types
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
      'no-var': 'error',
      'object-shorthand': 'error',
      'prefer-const': 'error',

      'studio51/empty-line-before-trailing-expression': 'error',
      'studio51/expanded-objects': 'error',

      // Blank line between class members, except a run of one-line fields.
      'lines-between-class-members': ['error', 'always', { exceptAfterSingleLine: true }],

      // Separate declaration groups from the logic around them.
      'padding-line-between-statements': [
        'error',
        // A run of declarations is one group; blank line before whatever follows…
        {
          blankLine: 'always',
          prev: ['const', 'let', 'var'],
          next: '*',
        },
        // …but consecutive declarations stay together (author's call).
        {
          blankLine: 'any',
          prev: ['const', 'let', 'var'],
          next: ['const', 'let', 'var'],
        },
        // Blank line before a declaration that follows real logic.
        {
          blankLine: 'always',
          prev: ['expression', 'block-like', 'if', 'for', 'while', 'switch'],
          next: ['const', 'let', 'var'],
        },
      ],
    },
  },
  {
    // A test may be as long as the story it tells.
    files: ['test/**'],
    rules: {
      'max-lines': 'off',
      'max-lines-per-function': 'off',
    },
  },
  { ignores: ['node_modules/', 'coverage/'] },
];
