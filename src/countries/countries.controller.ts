import { Controller, Get, Param, Delete, UseGuards } from '@nestjs/common';
import { CountriesService } from './countries.service';
import { ApiTokenGuard } from '../guards/api-token.guard';

@Controller('countries')
export class CountriesController {
  constructor(private readonly countriesService: CountriesService) {}

  @Get()
  list() {
    return this.countriesService.findAll();
  }

  @Get(':code')
  async getByCode(@Param('code') code: string) {
    const result = await this.countriesService.getByAlpha3WithCache(code);
    if (!result.data) {
      return { message: 'Country not found', source: result.source };
    }
    return { source: result.source, data: result.data };
  }

  @Delete(':alpha3Code')
  @UseGuards(ApiTokenGuard)
  delete(@Param('alpha3Code') alpha3Code: string) {
    return this.countriesService.deleteFromCache(alpha3Code);
  }
}
