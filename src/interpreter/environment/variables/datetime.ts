export interface DateData {
	year: number;
	month: number;
	weekDay: number;
	day: number;
}

export interface TimeData {
	hour: number;
	minute: number;
	second: number;
	ms: number;
}

export interface DateTimeProvider {
	getDate(timestampMs: number): DateData;
	getTime(timestampMs: number): TimeData;
}
