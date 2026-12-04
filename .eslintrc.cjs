module.exports = {
	env: {
		browser: true,
		es2021: true,
		node: true,
	},
	extends: [
		'eslint:recommended',
		'plugin:@typescript-eslint/recommended',
		'plugin:vue/vue3-essential',
		'plugin:prettier/recommended',
	],
	parserOptions: {
		ecmaVersion: 'latest',
		parser: '@typescript-eslint/parser',
		sourceType: 'module',
	},
	plugins: ['@typescript-eslint', 'vue'],
	rules: {
		// 缩进/引号格式统一交给 prettier/prettier 管理（避免两套规则互相冲突）
		'linebreak-style': ['error', 'windows'],
		semi: ['error', 'always'],
		'vue/multi-word-component-names': 'off',
		'@typescript-eslint/no-explicit-any': 'off',
		'@typescript-eslint/ban-types': 'off',
		'no-new-func': 'warn', // 禁止使用new Function
		'no-implied-eval': 'error', // 禁止使用隐式eval
		'no-eval': 'warn', // 禁止使用eval
		'prettier/prettier': [
			'error',
			{
				printWidth: 80,
				tabWidth: 2,
				useTabs: true,
				singleQuote: true,
				semi: true,
				trailingComma: 'es5',
				bracketSpacing: true,
				arrowParens: 'avoid',
				endOfLine: 'crlf',
			},
		],
	},
	overrides: [
		{
			env: {
				node: true,
			},
			files: ['.eslintrc.{js,cjs}'],
			parserOptions: {
				sourceType: 'script',
			},
		},
		// pptist 为引入的第三方编辑器源码：放宽风格类检查
		{
			files: ['src/pptist/**/*.{ts,vue,js}'],
			rules: {
				'no-useless-escape': 'warn',
			},
		},
	],
};
