import { Controller, Get, Param } from '@nestjs/common';
import { CountriesService } from './countries.service';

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
}
