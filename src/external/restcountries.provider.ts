import { Injectable } from '@nestjs/common';
import axios from 'axios';
import type {
  CountriesInfoProvider,
  CountryInfo,
} from './countries-info.provider';

interface RestCountriesApiCountry {
  cca3: string;
  name?: { common?: string };
  region?: string;
  subregion?: string;
  capital?: string[] | string;
  population?: number;
  flags?: { svg?: string; png?: string };
}

@Injectable()
export class RestCountriesProvider implements CountriesInfoProvider {
  async getByAlpha3(code: string): Promise<CountryInfo | null> {
    const url = `https://restcountries.com/v3.1/alpha/${encodeURIComponent(code)}?fields=cca3,name,region,subregion,capital,population,flags`;
    try {
      const { data } = await axios.get<RestCountriesApiCountry>(url);
      if (!data.cca3 || !data.name?.common) return null;
      const capital = Array.isArray(data.capital)
        ? (data.capital[0] ?? null)
        : typeof data.capital === 'string'
          ? data.capital
          : null;
      const info: CountryInfo = {
        alpha3Code: data.cca3,
        name: data.name.common,
        region: data.region ?? null,
        subregion: data.subregion ?? null,
        capital,
        population:
          typeof data.population === 'number' ? data.population : null,
        flagUrl: data.flags?.svg ?? data.flags?.png ?? null,
      };
      return info;
    } catch {
      return null;
    }
  }
  async getAll(): Promise<CountryInfo[]> {
    const url =
      'https://restcountries.com/v3.1/all?fields=cca3,name,region,subregion,capital,population,flags';
    try {
      const { data } = await axios.get<RestCountriesApiCountry[]>(url);
      if (!Array.isArray(data)) return [];
      return data
        .filter((raw) => raw.cca3 && raw.name?.common)
        .map((raw) => {
          const capital = Array.isArray(raw.capital)
            ? (raw.capital[0] ?? null)
            : typeof raw.capital === 'string'
              ? raw.capital
              : null;
          return {
            alpha3Code: raw.cca3,
            name: raw.name!.common!,
            region: raw.region ?? null,
            subregion: raw.subregion ?? null,
            capital,
            population:
              typeof raw.population === 'number' ? raw.population : null,
            flagUrl: raw.flags?.svg ?? raw.flags?.png ?? null,
          } as CountryInfo;
        });
    } catch {
      return [];
    }
  }
}
