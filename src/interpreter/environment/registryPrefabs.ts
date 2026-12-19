import type { EmbedData } from '../../embedData';
import {
	type AnyNativeFunction,
	makeBoolean,
	makeList,
	makeNada,
	makeNativeFunction,
	makeNumber,
	makeRegistry,
	makeText,
	type NumberValue,
	type RegistryValue,
	type RuntimeValue,
	type TextValue,
} from '../values';
import type { PSChannel } from './constructs/psChannel';
import type { PSDateTime } from './constructs/psDateTime';
import type { PSGuild } from './constructs/psGuild';
import type { PSMember } from './constructs/psMember';
import type { PSRole } from './constructs/psRole';

export function makeDateTime(datetime: PSDateTime): RegistryValue {
	const monthNames = [
		'Enero',
		'Febrero',
		'Marzo',
		'Abril',
		'Mayo',
		'Junio',
		'Julio',
		'Agosto',
		'Septiembre',
		'Octubre',
		'Noviembre',
		'Diciembre',
	];

	const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

	const { timestampMs, date, time } = datetime;

	const monthName = monthNames[date.month - 1];
	const dayName = dayNames[date.weekDay - 1];

	const values = {
		año: makeNumber(date.year),
		mes: makeNumber(date.month),
		dia: makeNumber(date.day),
		hora: makeNumber(time.hour),
		minuto: makeNumber(time.minute),
		segundo: makeNumber(time.second),
		milisegundo: makeNumber(time.ms),
		marcaHoraria: makeNumber(Math.floor(timestampMs / 1000)),
		diaSemana: makeNumber(date.weekDay),
		nombreMes: makeText(monthName),
		nombreDia: makeText(dayName),
	};

	const miembro = new Map<string, RuntimeValue>();
	miembro.set('año', values.año);
	miembro.set('anyo', values.año);
	miembro.set('años', values.año);
	miembro.set('anyos', values.año);
	miembro.set('mes', values.mes);
	miembro.set('meses', values.mes);
	miembro.set('día', values.dia);
	miembro.set('dia', values.dia);
	miembro.set('días', values.dia);
	miembro.set('dias', values.dia);
	miembro.set('hora', values.hora);
	miembro.set('horas', values.hora);
	miembro.set('minuto', values.minuto);
	miembro.set('minutos', values.minuto);
	miembro.set('segundo', values.segundo);
	miembro.set('segundos', values.segundo);
	miembro.set('milisegundo', values.milisegundo);
	miembro.set('milisegundos', values.milisegundo);
	miembro.set('marcaHoraria', values.marcaHoraria);
	miembro.set('marca', values.marcaHoraria);
	miembro.set('díaSemana', values.diaSemana);
	miembro.set('diaSemana', values.diaSemana);
	miembro.set('nombreMes', values.nombreMes);
	miembro.set('nombreDía', values.nombreDia);
	miembro.set('nombreDia', values.nombreDia);

	const registryValue = makeRegistry(miembro);

	miembro.set(
		'aTexto',
		makeNativeFunction(registryValue, ((self: RegistryValue) => {
			const dayName = self.entries.get('nombreDía') as TextValue;
			const days = self.entries.get('día') as NumberValue;
			const monthName = self.entries.get('nombreMes') as TextValue;
			const years = self.entries.get('año') as NumberValue;

			return makeText(
				`${dayName.value}, ${days.value} de ${monthName.value.toLowerCase()} de ${years.value}`,
			);
		}) as AnyNativeFunction),
	);

	return registryValue;
}

export function makeDiscordMember(member: PSMember): RegistryValue {
	//const user = await member.user.fetch(true);
	const values = {
		id: makeText(member.id),
		avatar: makeText(member.displayAvatarUrl()),
		//color: makeText(user.hexAccentColor),
		nombre: makeText(member.displayName),
		mención: makeText(`${member}`),
		//portada: makeText(user.bannerURL())
	};

	const miembro = new Map<string, RuntimeValue>();
	miembro
		.set('id', values.id)
		//.set('acento',  values.color)
		.set('avatar', values.avatar)
		//.set('color',   values.color)
		.set('icono', values.avatar)
		.set('ícono', values.avatar)
		//.set('imagen',  values.portada)
		.set('perfil', values.avatar)
		.set('pfp', values.avatar)
		//.set('portada', values.portada)
		.set('nombre', values.nombre)
		.set('mencion', values.mención)
		.set('mención', values.mención);

	return makeRegistry(miembro);
}

export function makeDiscordRole(role: PSRole): RegistryValue {
	const roleIcon = role.iconUrl({ size: 256 });

	const values = {
		id: makeText(role.id),
		nombre: makeText(role.name),
		mención: makeText(`${role}`),
		color: makeText(role.hexColor),
		ícono: roleIcon ? makeText(roleIcon) : makeNada(),
	};

	const rol = new Map<string, RuntimeValue>();
	rol.set('id', values.id)
		.set('nombre', values.nombre)
		.set('mencion', values.mención)
		.set('mención', values.mención)
		.set('color', values.color)
		.set('icono', values.ícono)
		.set('ícono', values.ícono);

	return makeRegistry(rol);
}

export function makeDiscordChannel(channel: PSChannel): RegistryValue {
	const isNSFW = 'nsfw' in channel && channel.nsfw;

	const values = {
		id: makeText(channel.id),
		nombre: makeText(channel.name),
		mención: makeText(`${channel}`),
		nsfw: makeBoolean(isNSFW),
	};

	const canal = new Map<string, RuntimeValue>();
	canal
		.set('id', values.id)
		.set('nombre', values.nombre)
		.set('mencion', values.mención)
		.set('mención', values.mención)
		.set('nsfw', values.nsfw);

	return makeRegistry(canal);
}

export async function makeDiscordGuild(guild: PSGuild): Promise<RegistryValue> {
	const iconUrl = guild.iconUrl({ extension: 'jpg', size: 512 });
	const description = guild.description;
	const systemChannel = guild.systemChannel;
	const bannerUrl = guild.bannerUrl({ extension: 'jpg', size: 1024 });
	const premiumTier = guild.premiumTier ? `Nivel ${guild.premiumTier}` : 'Sin Nivel';
	const splashUrl = guild.splashUrl({ extension: 'jpg', size: 512 });

	const values = {
		id: makeText(guild.id),
		nombre: makeText(guild.name),
		ícono: iconUrl ? makeText(iconUrl) : makeNada(),
		descripción: description ? makeText(description) : makeNada(),
		canalSistema: systemChannel ? makeDiscordChannel(systemChannel) : makeNada(),
		cartel: bannerUrl ? makeText(bannerUrl) : makeNada(),
		nivel: makeText(premiumTier),
		imagenInvitación: splashUrl ? makeText(splashUrl) : makeNada(),
		dueño: makeDiscordMember(guild.owner),
	};

	const servidor = new Map<string, RuntimeValue>()
		.set('id', values.id)
		.set('nombre', values.nombre)
		.set('icono', values.ícono)
		.set('ícono', values.ícono)
		.set('descripcion', values.descripción)
		.set('descripción', values.descripción)
		.set('canalSistema', values.canalSistema)
		.set('canalDeSistema', values.canalSistema)
		.set('cartel', values.cartel)
		.set('portada', values.cartel)
		.set('nivel', values.nivel)
		.set('imagenInvitacion', values.imagenInvitación)
		.set('imagenInvitación', values.imagenInvitación)
		.set('dueño', values.dueño);

	return makeRegistry(servidor);
}

export function makeEmbedRegistry(embed: EmbedData): RegistryValue {
	const properties = new Map<string, RuntimeValue>()
		.set('color', makeText(`#${(embed.data.color || 0).toString(16).padStart(6, '0')}`))
		.set('título', makeText(embed.data.title || ''))
		.set('descripción', makeText(embed.data.description || ''));

	const embedData = embed.data;

	if (embedData.fields) {
		const fields = [];

		for (const field of embedData.fields) {
			const fieldProps = new Map<string, RuntimeValue>()
				.set('nombre', makeText(field.name || ''))
				.set('valor', makeText(field.value || ''))
				.set('alineado', makeBoolean(field.inline ?? false));

			fields.push(makeRegistry(fieldProps));
		}

		properties.set('enlace', makeList(fields));
	}

	if (embedData.author)
		properties.set(
			'autor',
			makeRegistry(
				new Map()
					.set(
						'nombre',
						embedData.author.name ? makeText(embedData.author.name) : makeNada(),
					)
					.set(
						'ícono',
						embedData.author.iconUrl ? makeText(embedData.author.iconUrl) : makeNada(),
					),
			),
		);

	if (embedData.footer)
		properties.set(
			'pie',
			makeRegistry(
				new Map()
					.set(
						'texto',
						embedData.footer.text ? makeText(embedData.footer.text) : makeNada(),
					)
					.set(
						'ícono',
						embedData.footer.iconUrl ? makeText(embedData.footer.iconUrl) : makeNada(),
					),
			),
		);

	if (embedData.timestamp)
		properties.set('tiempo', makeText(`<t:${+embedData.timestamp / 1000}:F>`));

	if (embedData.imageUrl) properties.set('imagen', makeText(embedData.imageUrl));

	if (embedData.thumbUrl) properties.set('miniatura', makeText(embedData.thumbUrl));

	if (embedData.url) properties.set('enlace', makeText(embedData.url));

	return makeRegistry(properties);
}
