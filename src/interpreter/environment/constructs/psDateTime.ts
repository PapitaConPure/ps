import type { DateData, DateTimeProvider, TimeData } from '../variables/datetime';

export interface PSDateTimeCreationData {
	timestampMs: number;
	provider: DateTimeProvider;
}

export class PSDateTime {
	timestampMs: number;
	date: DateData;
	time: TimeData;

	constructor(data: PSDateTimeCreationData) {
		const { timestampMs, provider } = data;
		this.timestampMs = timestampMs;
		this.date = provider.getDate(timestampMs);
		this.time = provider.getTime(timestampMs);
	}
}
