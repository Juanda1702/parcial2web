import {
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Country } from './entities/country.entity';
import { COUNTRIES_INFO_PROVIDER } from '../external/countries-info.provider';
import type { CountriesInfoProvider } from '../external/countries-info.provider';
import { TravelPlan } from '../travel-plans/entities/travel-plan.entity';

@Injectable()
export class CountriesService {
  constructor(
    @InjectRepository(Country)
    private readonly countryRepo: Repository<Country>,
    @InjectRepository(TravelPlan)
    private readonly plansRepo: Repository<TravelPlan>,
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

  async deleteFromCache(
    alpha3Code: string,
  ): Promise<{ deleted: true; code: string }> {
    const code = alpha3Code.toUpperCase();
    const country = await this.countryRepo.findOne({
      where: { alpha3Code: code },
    });
    if (!country) {
      throw new NotFoundException('Country not found in cache');
    }

    const plansCount = await this.plansRepo.count({
      where: { countryCode: code },
    });
    if (plansCount > 0) {
      throw new ConflictException(
        'Cannot delete country with associated travel plans',
      );
    }

    await this.countryRepo.delete({ alpha3Code: code });
    return { deleted: true, code };
  }
}
