import pc from 'picocolors';
import {
	declareContext,
	declareNatives,
	Interpreter,
	Lexer,
	makeNada,
	Parser,
	Scope,
	stringifyPSAST,
	type Token,
} from '../../src';
import type { ProgramStatement } from '../../src/ast/statements';
import type { EvaluationResult } from '../../src/interpreter';
import type { RuntimeValue } from '../../src/interpreter/values';
import { shortenText } from '../../src/util/utils';
import TestEnvironmentProvider from '../testEnvironmentProvider';

export interface ExecutePSOptions {
	args?: string[];
	log?: boolean;
	skipInterpreter?: boolean;
	savedData?: Record<string, RuntimeValue>;
}

export interface ExecutePSResult extends EvaluationResult {
	lexer: Lexer;
	parser: Parser;
	interpreter: Interpreter;
	tokens: Token[];
	tree: ProgramStatement;
	scope?: Scope;
	provider?: TestEnvironmentProvider;
}

export async function executePS(
	code: string,
	options: ExecutePSOptions = {},
): Promise<ExecutePSResult> {
	const { args, log = false, skipInterpreter = false, savedData = {} } = options;
	const isTestDrive = args == null;

	const lexer = new Lexer();
	const parser = new Parser();
	const interpreter = new Interpreter();

	const tokens = lexer.tokenize(code);
	if (log)
		console.table(
			tokens.map((token) => ({
				...token.json,
				value:
					typeof token.value === 'string'
						? shortenText(token.value, 32, '[...]')
						: token.value,
			})),
		);

	const tree = parser.parse(tokens);
	if (log) {
		console.log(pc.bold('\nÁrbol:'));
		console.log(stringifyPSAST(tree, 3));
	}

	if (skipInterpreter)
		return {
			lexer,
			parser,
			interpreter,
			tokens,
			tree,
			returned: makeNada(),
			inputStack: [],
			sendStack: [],
			saveTable: new Map(),
			errorStack: [],
		};

	const scope = new Scope(interpreter);
	const provider = new TestEnvironmentProvider();
	declareNatives(scope);
	const actualSavedData = new Map<string, RuntimeValue>(Object.entries(savedData));
	await declareContext(scope, provider, actualSavedData);

	const result = await interpreter.evaluateProgram(
		tree,
		scope,
		code,
		provider,
		args,
		isTestDrive,
	);
	if (log) {
		console.log(pc.bold('\nResultado:'));
		console.log(stringifyPSAST(result));
		console.log('-'.repeat(119));
	}

	return {
		lexer,
		parser,
		interpreter,
		tokens,
		tree,
		scope,
		...result,
	};
}
