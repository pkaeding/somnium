export interface Place { name: string; lat: number; lon: number }
/** Default is simply a city near 40 degrees north. */
export const CITIES: readonly Place[] = [
  { name: 'Madrid', lat: 40.4, lon: -3.7 },
  { name: 'New York', lat: 40.7, lon: -74 },
  { name: 'Los Angeles', lat: 34.1, lon: -118.2 },
  { name: 'London', lat: 51.5, lon: -0.1 },
  { name: 'Reykjavik', lat: 64.1, lon: -21.9 },
  { name: 'Tokyo', lat: 35.7, lon: 139.7 },
  { name: 'Mumbai', lat: 19.1, lon: 72.9 },
  { name: 'Nairobi', lat: -1.3, lon: 36.8 },
  { name: 'São Paulo', lat: -23.6, lon: -46.6 },
  { name: 'Sydney', lat: -33.9, lon: 151.2 },
  { name: 'North Pole', lat: 89.9, lon: 0 },
];
