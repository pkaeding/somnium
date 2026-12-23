export interface Place { name: string; lat: number; lon: number; /** Time zone name. Without one, the computer's own. */ tz?: string }
/** Default is simply a city near 40 degrees north. */
export const CITIES: readonly Place[] = [
  { name: 'Madrid', lat: 40.4, lon: -3.7, tz: 'Europe/Madrid' },
  { name: 'New York', lat: 40.7, lon: -74, tz: 'America/New_York' },
  { name: 'Los Angeles', lat: 34.1, lon: -118.2, tz: 'America/Los_Angeles' },
  { name: 'London', lat: 51.5, lon: -0.1, tz: 'Europe/London' },
  { name: 'Reykjavik', lat: 64.1, lon: -21.9, tz: 'Atlantic/Reykjavik' },
  { name: 'Tokyo', lat: 35.7, lon: 139.7, tz: 'Asia/Tokyo' },
  { name: 'Mumbai', lat: 19.1, lon: 72.9, tz: 'Asia/Kolkata' },
  { name: 'Nairobi', lat: -1.3, lon: 36.8, tz: 'Africa/Nairobi' },
  { name: 'São Paulo', lat: -23.6, lon: -46.6, tz: 'America/Sao_Paulo' },
  { name: 'Sydney', lat: -33.9, lon: 151.2, tz: 'Australia/Sydney' },
  { name: 'North Pole', lat: 89.9, lon: 0, tz: 'UTC' },
];
