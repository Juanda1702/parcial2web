export const COUNTRIES_INFO_PROVIDER = Symbol('COUNTRIES_INFO_PROVIDER');

export interface CountryInfo {
  alpha3Code: string;
  name: string;
  region: string | null;
  subregion: string | null;
  capital: string | null;
  population: number | null;
  flagUrl: string | null;
}

export interface CountriesInfoProvider {
  getByAlpha3(code: string): Promise<CountryInfo | null>;
  getAll(): Promise<CountryInfo[]>;
}
