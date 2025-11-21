import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Country } from './entities/country.entity';
import { COUNTRIES_INFO_PROVIDER } from '../external/countries-info.provider';
import type { CountriesInfoProvider } from '../external/countries-info.provider';

@Injectable()
export class CountriesService {
  constructor(
    @InjectRepository(Country)
    private readonly countryRepo: Repository<Country>,
    @Inject(COUNTRIES_INFO_PROVIDER)
    private readonly infoProvider: CountriesInfoProvider,
  ) {}

  findAll(): Promise<Country[]> {
    return this.countryRepo.find({ order: { name: 'ASC' } });
  }

  async getByAlpha3WithCache(
    code: string,
  ): Promise<{ source: 'cache' | 'api'; data: Country | null }> {
    const normalized = code.toUpperCase();
    let country = await this.countryRepo.findOne({
      where: { alpha3Code: normalized },
    });
    if (country) return { source: 'cache', data: country };

    const info = await this.infoProvider.getByAlpha3(normalized);
    if (!info) return { source: 'api', data: null };

    country = this.countryRepo.create(info);
    await this.countryRepo.save(country);
    return { source: 'api', data: country };
  }
}
