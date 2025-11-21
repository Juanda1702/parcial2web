import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Country } from './entities/country.entity';
import { CountriesService } from './countries.service';
import { CountriesController } from './countries.controller';
import { COUNTRIES_INFO_PROVIDER } from '../external/countries-info.provider';
import { RestCountriesProvider } from '../external/restcountries.provider';
import { TravelPlan } from '../travel-plans/entities/travel-plan.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Country, TravelPlan])],
  controllers: [CountriesController],
  providers: [
    CountriesService,
    { provide: COUNTRIES_INFO_PROVIDER, useClass: RestCountriesProvider },
  ],
  exports: [CountriesService, TypeOrmModule],
})
export class CountriesModule {}
