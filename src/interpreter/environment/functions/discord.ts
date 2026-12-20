/** biome-ignore-all lint/correctness/noEmptyPattern: Explicitly stating that all these functions take an array of args. */

import {
	type BooleanValue,
	makeBoolean,
	makeNada,
	makePromise,
	type NadaValue,
	type NativeFunction,
	type PromiseValue,
	type RegistryValue,
	type TextValue,
	ValueKinds,
} from '../../values';
import { ensureFn, expectParam, expectRegistryWithKeys } from '../nativeUtils';
import { makeDiscordChannel, makeDiscordMember, makeDiscordRole } from '../registryPrefabs';
import type { NativeFunctionEntry } from './types';

const roleProps = ['id', 'nombre', 'mencion', 'color', 'icono'] as const;
const memberProps = ['id', 'nombre', 'mencion', 'perfil'] as const;

const buscarCanal: NativeFunction<null, [TextValue], RegistryValue | NadaValue> = (
	_self,
	[búsqueda],
	scope,
) => {
	const búsquedaResult = expectParam('búsqueda', búsqueda, ValueKinds.TEXT, scope);

	const channel = scope.interpreter.provider.fetchChannel(búsquedaResult.value);

	if (!channel) return makeNada();

	return makeDiscordChannel(channel);
};

const buscarMiembro: NativeFunction<null, [TextValue], RegistryValue | NadaValue> = (
	_self,
	[búsqueda],
	scope,
) => {
	const búsquedaResult = expectParam('búsqueda', búsqueda, ValueKinds.TEXT, scope);

	const member = scope.interpreter.provider.fetchMember(búsquedaResult.value);

	if (!member) return makeNada();

	return makeDiscordMember(member);
};

const buscarRol: NativeFunction<null, [TextValue], RegistryValue | NadaValue> = (
	_self,
	[búsqueda],
	scope,
) => {
	const búsquedaResult = expectParam('búsqueda', búsqueda, ValueKinds.TEXT, scope);

	const role = scope.interpreter.provider.fetchRole(búsquedaResult.value);

	if (!role) return makeNada();

	return makeDiscordRole(role);
};

const crearCanal: NativeFunction<null, [TextValue], PromiseValue<RegistryValue | NadaValue>> = (
	_self,
	[nombre],
	scope,
) => {
	const nombreResult = expectParam('nombre', nombre, ValueKinds.TEXT, scope);

	return makePromise(async () => {
		const channel = await scope.interpreter.provider.createChannel(nombreResult.value);

		if (!channel) return makeNada();

		return makeDiscordChannel(channel);
	});
};

const darRol: NativeFunction<null, [RegistryValue, RegistryValue], PromiseValue<BooleanValue>> = (
	_self,
	[rol, miembro],
	scope,
) => {
	const rolResult = expectRegistryWithKeys('rol', rol, roleProps, scope);
	const miembroResult = expectRegistryWithKeys('miembro', miembro, memberProps, scope);

	const roleId = `${rolResult.id}`;
	const memberId = `${miembroResult.id}`;

	return makePromise(async () => {
		return makeBoolean(await scope.interpreter.provider.giveRole(roleId, memberId));
	});
};

export const discordFunctions: NativeFunctionEntry[] = [
	{ id: 'buscarCanal', fn: (it) => ensureFn(it).arg('Text').appliesTo(buscarCanal) },
	{ id: 'buscarMiembro', fn: (it) => ensureFn(it).arg('Text').appliesTo(buscarMiembro) },
	{ id: 'buscarRol', fn: (it) => ensureFn(it).arg('Text').appliesTo(buscarRol) },
	{ id: 'crearCanal', fn: (it) => ensureFn(it).arg('Text').appliesTo(crearCanal) },
	{ id: 'darRol', fn: (it) => ensureFn(it).arg('Registry').arg('Registry').appliesTo(darRol) },
];
