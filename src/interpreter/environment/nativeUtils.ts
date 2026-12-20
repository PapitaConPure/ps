import type { ArgumentExpression } from '../../ast/expressions';
import type { BlockStatement } from '../../ast/statements';
import type { EmbedData } from '../../embedData';
import type { Interpreter } from '..';
import type { Scope } from '../scope';
import {
	type AnyNativeFunction,
	type AssertedRuntimeValue,
	coerceValue,
	type FunctionValue,
	isOperable,
	isValidText,
	type ListValue,
	makeBoolean,
	makeEmbed,
	makeFunction,
	makeList,
	makeNada,
	makeNativeFunction,
	makeNumber,
	makePromise,
	makeRegistry,
	makeText,
	type NadaValue,
	type NativeFunction,
	type NativeFunctionValue,
	type PrimitiveValue,
	type RegistryValue,
	type RuntimeInternalValue,
	type RuntimeValue,
	type TangibleValue,
	type ValueKind,
	ValueKinds,
	ValueKindTranslationLookups,
	valueMakers,
} from '../values';

export const psFileRegex =
	/(http:\/\/|https:\/\/)(www\.)?(([a-zA-Z0-9-]){1,}\.){1,4}([a-zA-Z]){2,6}\/[a-zA-Z-_/.0-9#:?=&;,]*\.(txt|png|jpg|jpeg|webp|gif|webm|mp4|mp3|wav|flac|ogg)[a-zA-Z-_.0-9#:?=&;,]*/i;
export const psImageRegex =
	/(http:\/\/|https:\/\/)(www\.)?(([a-zA-Z0-9-]){1,}\.){1,4}([a-zA-Z]){2,6}\/[a-zA-Z-_/.0-9#:?=&;,]*\.(png|jpg|jpeg|webp)[a-zA-Z-_.0-9#:?=&;,]*/i;
export const psLinkRegex =
	/(http:\/\/|https:\/\/)(www\.)?(([a-zA-Z0-9-]){1,}\.){1,4}([a-zA-Z]){2,6}(\/[a-zA-Z-_/.0-9#:?=&;,]*)?/i;

export function makeKindFromValue<TKind extends ValueKind>(
	kind: TKind,
	...values: [RuntimeInternalValue<TKind>, ...unknown[]]
): AssertedRuntimeValue<TKind> {
	switch (kind) {
		case ValueKinds.NUMBER: {
			const valueMaker = valueMakers[kind];
			return valueMaker?.(values[0]) as AssertedRuntimeValue<TKind>;
		}

		case ValueKinds.TEXT: {
			const valueMaker = valueMakers[kind];
			return valueMaker?.(values[0]) as AssertedRuntimeValue<TKind>;
		}

		case ValueKinds.BOOLEAN: {
			const valueMaker = valueMakers[kind];
			return valueMaker?.(values[0]) as AssertedRuntimeValue<TKind>;
		}

		case ValueKinds.LIST:
			return makeList(
				Array.isArray(values[0]) ? values[0] : (values as RuntimeValue[]),
			) as AssertedRuntimeValue<TKind>;

		case ValueKinds.REGISTRY:
			return makeRegistry(
				values[0] as Map<string, RuntimeValue>,
			) as AssertedRuntimeValue<TKind>;

		case ValueKinds.NATIVE_FN:
			return makeNativeFunction(
				null,
				values[0] as AnyNativeFunction,
			) as AssertedRuntimeValue<TKind>;

		case ValueKinds.FUNCTION:
			return makeFunction(
				values[0] as unknown as BlockStatement,
				values[1] as ArgumentExpression[],
				values[2] as Scope,
			) as AssertedRuntimeValue<TKind>;

		case ValueKinds.EMBED: {
			const embed = makeEmbed();
			embed.value = values[0] as EmbedData;
			return embed as AssertedRuntimeValue<TKind>;
		}

		case ValueKinds.PROMISE: {
			return makePromise(
				values[0] as () => Promise<TangibleValue>,
			) as AssertedRuntimeValue<TKind>;
		}

		case ValueKinds.NADA:
			return makeNada() as AssertedRuntimeValue<TKind>;

		default:
			throw 'Tipo de dato inválido al intentar crear un RuntimeValue desde tipo de dato y valor primitivo';
	}
}

interface MakeRuntimeValueFromInternalValueOptions {
	omitFunctions?: boolean;
	depth?: number;
}
export function makeRuntimeValueFromInternalValue(
	value: unknown,
	options: MakeRuntimeValueFromInternalValueOptions = {},
): RuntimeValue {
	const { omitFunctions = false, depth = 4 } = options;

	if (value == null) return makeNada();

	if ((value as RuntimeValue).kind === 'Nada' && (value as NadaValue).value === null)
		return value as NadaValue;

	if (
		(value as RuntimeValue).kind
		&& (value as RuntimeValue).compareTo
		&& (value as RuntimeValue).equals
		&& ((value as PrimitiveValue).value
			|| (value as ListValue).elements
			|| (value as RegistryValue).entries
			|| (value as NativeFunctionValue).call)
	)
		return value as RuntimeValue;

	if (typeof value === 'number') return makeNumber(value);

	if (typeof value === 'bigint') return makeNumber(Number(value));

	if (typeof value === 'string') return makeText(value);

	if (typeof value === 'boolean') return makeBoolean(value);

	if (typeof value === 'function') {
		if (omitFunctions) return makeNada();

		return makeNativeFunction(null, () => value.call(null));
	}

	if (Array.isArray(value)) {
		if (depth === 0) return makeText('[]');

		return makeList(
			value.map((v) =>
				makeRuntimeValueFromInternalValue(v, { omitFunctions, depth: depth - 1 }),
			),
		);
	}

	if (typeof value === 'object') {
		if (depth === 0) return makeText('{}');

		if (value instanceof Set)
			return makeList(
				[...value.values()].map((v) =>
					makeRuntimeValueFromInternalValue(v, { omitFunctions, depth: depth - 1 }),
				),
			);

		if (value instanceof Map)
			return makeRegistry(
				new Map(
					[...value.entries()].map(([k, v]) => [
						`${k}`,
						makeRuntimeValueFromInternalValue(v, {
							omitFunctions,
							depth: depth - 1,
						}),
					]),
				),
			);

		return makeRegistry(
			new Map(
				Object.entries(value).map(([k, v]) => [
					k,
					makeRuntimeValueFromInternalValue(v, { omitFunctions, depth: depth - 1 }),
				]),
			),
		);
	}

	return makeNada();
}

/**
 * @param name El nombre públicamente representativo del argumento que se pide del usuario.
 * @param coerced El valor ya convertido de este argumento de la Función nativa.
 * @param kind El tipo de valor del argumento de la Función nativa.
 * @param scope El {@link Scope} de la Función nativa que llama esta función.
 */
function verifyParam<TKind extends ValueKind>(
	name: string,
	coerced: AssertedRuntimeValue<TKind>,
	kind: TKind,
	scope: Scope,
) {
	if (kind === ValueKinds.NUMBER && !isOperable(coerced))
		throw scope.interpreter.TuberInterpreterError(
			`Se recibió un valor inválido para parámetro de tipo **Número**: \`${name}\``,
		);

	if (kind === ValueKinds.TEXT && !isValidText(coerced))
		throw scope.interpreter.TuberInterpreterError(
			`Se recibió un valor inválido para parámetro de tipo **Texto**: \`${name}\``,
		);
}

/**
 * Función de utilidad para asegurarse de que un parámetro existe y si es del tipo esperado.
 *
 * Si el parámetro existe y puede ser convertido al valor esperado correctamente (si no lo era antes), devuelve el resultado de esa conversión. En cualquier otro caso, arroja un error.
 *
 * @param name El nombre públicamente representativo del argumento que se pide del usuario.
 * @param value El valor del argumento tal como fue facilitado por el usuario, si existe.
 * @param kind El tipo de valor del argumento de la Función nativa.
 * @param scope El {@link Scope} de la Función nativa que llama esta función.
 */
export function expectParam<TKind extends ValueKind>(
	name: string,
	value: RuntimeValue,
	kind: TKind,
	scope: Scope,
): AssertedRuntimeValue<TKind> {
	if (value == null)
		throw scope.interpreter.TuberInterpreterError(
			`Se esperaba un valor para el parámetro requerido \`${name}\` en Función nativa`,
		);

	if (value.kind === ValueKinds.NADA)
		throw scope.interpreter.TuberInterpreterError(
			`Se esperaba un **${ValueKindTranslationLookups.get(kind)}** para el parámetro requerido \`${name}\` en Función nativa, pero se recibió **Nada**`,
		);

	const coerced = coerceValue(scope.interpreter, value, kind);
	verifyParam(name, coerced, kind, scope);

	return coerced;
}

/**
 * Función de utilidad para recibir un parámetro opcional y siempre conseguir un valor del tipo deseado.
 * Usado para parámetros opcionales que necesitan ser de un tipo específico y tienen un valor por defecto del mismo tipo.
 *
 * Devuelve un {@link RuntimeValue} "resultado" cuyo tipo es el tipo especificado y cuyos valores dependen de si el parámetro existe o no:
 * * Si el parámetro existe y puede ser convertido al tipo esperado correctamente, el resultado es el valor convertido al tipo deseado (si no lo era de antemano).
 * * Si el parámetro existe y no puede ser convertido al tipo esperado o su valor no corresponde, se lanzará un error.
 * * Si el parámetro no existe, se devuelve el valor por defecto especificado envuelto en un {@link RuntimeValue} del tipo especificado.
 *
 * @param name El nombre públicamente representativo del argumento que se pide del usuario.
 * @param value El valor del argumento tal como fue facilitado por el usuario, si existe.
 * @param kind El tipo de valor del argumento de la Función nativa.
 * @param scope El {@link Scope} de la Función nativa que llama esta función.
 * @param {...*} fallback Definición del valor por defecto. Para la mayoría de tipos, solo se pasa un parámetro que es meramente el valor. Para Listas puedes pasar un argumento de Array o varios argumentos de sus elementos. Para tipos de Función no-nativa, se pasan el cuerpo de la Función, los argumentos y el {@link Scope} de la misma.
 */
export function getParamOrDefault<TKind extends ValueKind>(
	name: string,
	value: RuntimeValue,
	kind: TKind,
	scope: Scope,
	...fallback: [RuntimeInternalValue<TKind>, ...unknown[]]
): AssertedRuntimeValue<TKind> {
	if (value == null || value.kind === ValueKinds.NADA)
		return makeKindFromValue(kind, ...fallback) ?? (makeNada() as AssertedRuntimeValue<TKind>);

	const coerced = coerceValue(scope.interpreter, value, kind);
	verifyParam(name, coerced, kind, scope);

	return coerced;
}

/**
 * Función de utilidad para verificar si un parámetro existe y si es del tipo esperado. Usado para parámetros opcionales que necesitan ser de un tipo específico.
 *
 * Devuelve un arreglo de 2 elementos cuyos valores dependen de si el parámetro existe o no.
 *
 * El primer elemento del arreglo indica si el parámetro existe. El segundo devuelve un {@link RuntimeValue} "resultado" cuyo tipo depende de si el parámetro existe o no:
 * * Si el parámetro existe y puede ser convertido al tipo esperado correctamente, el resultado es el valor convertido al tipo deseado (si no lo era de antemano).
 * * Si el parámetro existe y no puede ser convertido al tipo esperado o su valor no corresponde, se lanzará un error.
 * * Si el parámetro no existe, se devuelve Nada independientemente del tipo.
 *
 * @param value El valor del argumento tal como fue facilitado por el usuario, si existe.
 * @param kind El tipo de valor del argumento de la Función nativa.
 * @param scope El {@link Scope} de la Función nativa que llama esta función.
 */
export function getParamOrNada<TKind extends ValueKind>(
	name: string,
	value: RuntimeValue,
	kind: TKind,
	scope: Scope,
): [false, NadaValue] | [true, AssertedRuntimeValue<TKind>] {
	if (value == null || value.kind === ValueKinds.NADA) return [false, makeNada()];

	const coerced = coerceValue(scope.interpreter, value, kind);
	verifyParam(name, coerced, kind, scope);

	return [true, coerced];
}

export function expectRegistryWithKeys<TKey extends string>(
	name: string,
	value: RuntimeValue,
	keys: Iterable<TKey>,
	scope: Scope,
): Record<TKey, unknown> {
	const record: Record<TKey, unknown> = {} as Record<TKey, unknown>;
	const registryResult = expectParam(name, value, ValueKinds.REGISTRY, scope);

	for (const key of keys) {
		const value = registryResult.entries.get(key);

		if (value == null)
			throw scope.interpreter.TuberInterpreterError(
				`Se esperaba un *Registro* con las claves: **${[...keys].map((k) => `\`${k}\``).join(', ')}** para el parámetro requerido \`${name}\` en Función nativa.`,
			);

		record[key] = runtimeValueToJSON(value);
	}

	return record;
}

export function runtimeValueToJSON(value: RuntimeValue) {
	switch (value.kind) {
		case ValueKinds.LIST:
			return value.elements;
		case ValueKinds.REGISTRY:
			return registryToJSON(value);
		case ValueKinds.NATIVE_FN:
			return value.call;
		case ValueKinds.FUNCTION:
			return (it: Interpreter, scope: Scope, mustBeDeclared?: boolean) =>
				value.lambda
					? it.evaluate(value.expression, scope, mustBeDeclared)
					: it.evaluateStatement(value.body, scope);
		case ValueKinds.CANVAS:
			return value.canvas;
		case ValueKinds.IMAGE:
			return value.buffer;
		case ValueKinds.PROMISE:
			return value.promised;
		default:
			return value.value;
	}
}

function registryToJSON(registry: RegistryValue) {
	const record = {} as Record<string, unknown>;
	for (const [key, value] of registry.entries) record[key] = runtimeValueToJSON(value);
	return record;
}

export function calculatePositionOffset(value: number, length: number) {
	value = Math.floor(value);

	if (value < 0) value = length + value;

	return value;
}

/**
 * Dispone una evaluación de llamado de PuréScript por medio de una Función nativa
 * @returns Una Función que recibe parámetros RuntimeValue y realiza una evaluación de PuréScript
 */
export function makePredicateFn(
	name: string,
	fn: FunctionValue,
	scope: Scope,
): (...args: RuntimeValue[]) => RuntimeValue {
	const it = scope.interpreter;

	if (fn == null)
		throw it.TuberInterpreterError(
			`Se esperaba un valor para el parámetro requerido \`${name}\` en Función nativa`,
		);

	if (!it.isAnyOf(fn, ValueKinds.FUNCTION, ValueKinds.NATIVE_FN))
		throw it.TuberInterpreterError(
			`Se esperaba una Función para el parámetro requerido \`${name}\` en Función nativa`,
		);

	return (...args) => it.callFunction(fn, args, scope);
}

interface ArgSpec<TValueKind extends ValueKind = ValueKind> {
	kind?: TValueKind;
	optional?: boolean;
	rest?: boolean;
}

type ArgsFromSpecs<TArgSpec extends readonly ArgSpec[]> = TArgSpec extends readonly [
	...infer TFirstArgs,
	infer TLastArg,
]
	? TLastArg extends ArgSpec<infer TArgValueKind> & { rest: true }
		? [
				...{
					[TArgSpecKey in keyof TFirstArgs]: TFirstArgs[TArgSpecKey] extends ArgSpec<
						infer TFirstArgsKey
					>
						? TFirstArgs[TArgSpecKey]['optional'] extends true
							? AssertedRuntimeValue<TFirstArgsKey> | NadaValue
							: AssertedRuntimeValue<TFirstArgsKey>
						: never;
				},
				...AssertedRuntimeValue<TArgValueKind>[],
			]
		: {
				[TArgSpecKey in keyof TArgSpec]: TArgSpec[TArgSpecKey] extends ArgSpec<infer K>
					? TArgSpec[TArgSpecKey]['optional'] extends true
						? AssertedRuntimeValue<K> | NadaValue
						: AssertedRuntimeValue<K>
					: never;
			}
	: [];

export type OptionalArg<TValue extends Exclude<RuntimeValue, NadaValue>> = TValue | NadaValue;

interface SpecChain<TSelf extends RuntimeValue | null, TSpecs extends readonly ArgSpec[]> {
	arg<TValueKind extends ValueKind = ValueKind>(
		kind?: TValueKind,
	): SpecChain<TSelf, [...TSpecs, ArgSpec<TValueKind>]>;

	opt<TValueKind extends ValueKind>(
		kind?: TValueKind,
	): SpecChain<TSelf, [...TSpecs, ArgSpec<TValueKind> & { optional: true }]>;

	rest<TValueKind extends ValueKind = ValueKind>(
		kind?: TValueKind,
	): SpecChain<TSelf, [...TSpecs, { kind: TValueKind; rest: true }]>;

	appliesTo<TSelfImplied extends TSelf, TReturn extends RuntimeValue>(
		fn: NativeFunction<TSelfImplied, ArgsFromSpecs<TSpecs>, TReturn>,
	): AnyNativeFunction<TSelfImplied>;
}

export function ensureAnyNativeFn<TSelf extends RuntimeValue | null>(interpreter: Interpreter) {
	function buildChain<TSpecs extends readonly ArgSpec[]>(
		specs: TSpecs,
	): SpecChain<TSelf, TSpecs> {
		return {
			arg(kind) {
				return buildChain([...specs, { kind, optional: false }] as const);
			},

			opt(kind) {
				return buildChain([...specs, { kind, optional: true }] as const);
			},

			rest(kind) {
				return buildChain([...specs, { kind, rest: true }] as const);
			},

			appliesTo(fn) {
				return (self, args, scope) => {
					const checked: RuntimeValue[] = [];

					for (let i = 0; i < specs.length; i++) {
						const spec = specs[i];
						const value = args[i];

						if (spec.rest) {
							const restValues = args.slice(i);

							return fn(
								self,
								[
									...checked,
									...restValues.map((v) => (v == null ? makeNada() : v)),
								] as ArgsFromSpecs<TSpecs>,
								scope,
							);
						}

						if (value == null) {
							if (!spec.optional)
								throw interpreter.TuberInterpreterError(
									`Falta argumento en posición ${i}`,
								);

							checked[i] = makeNada();
							continue;
						}

						if (value.kind === ValueKinds.NADA) {
							if (!spec.optional)
								throw interpreter.TuberInterpreterError(
									`Argumento ${i} no puede ser Nada`,
								);

							checked[i] = value;
							continue;
						}

						if (spec.kind) {
							checked[i] = coerceValue(interpreter, value, spec.kind);
							continue;
						}

						checked[i] = value;
					}

					return fn(self, checked as ArgsFromSpecs<TSpecs>, scope);
				};
			},
		};
	}

	return buildChain([] as const);
}

export const ensureFn = (it: Interpreter) => ensureAnyNativeFn<null>(it);

export const ensureMethod = <TSelf extends RuntimeValue>(it: Interpreter) =>
	ensureAnyNativeFn<TSelf>(it);
