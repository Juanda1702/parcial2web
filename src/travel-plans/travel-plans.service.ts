import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TravelPlan } from './entities/travel-plan.entity';
import { CreateTravelPlanDto } from './dto/create-travel-plan.dto';
import { CountriesService } from '../countries/countries.service';

@Injectable()
export class TravelPlansService {
  constructor(
    @InjectRepository(TravelPlan)
    private readonly plansRepo: Repository<TravelPlan>,
    private readonly countriesService: CountriesService,
  ) {}

  findAll() {
    return this.plansRepo.find({ order: { createdAt: 'DESC' } });
  }

  findOne(id: string) {
    return this.plansRepo.findOne({ where: { id } });
  }

  async create(dto: CreateTravelPlanDto) {
    const { source, data: country } =
      await this.countriesService.getByAlpha3WithCache(dto.countryCode);
    if (!country) {
      throw new BadRequestException('Country code not found');
    }
    // Validar rango de fechas
    if (new Date(dto.endDate) < new Date(dto.startDate)) {
      throw new BadRequestException('endDate must be after startDate');
    }

    const plan = this.plansRepo.create({
      countryCode: country.alpha3Code,
      title: dto.title,
      startDate: dto.startDate,
      endDate: dto.endDate,
      notes: dto.notes ?? null,
    });
    const saved = await this.plansRepo.save(plan);
    return { created: true, countrySource: source, data: saved };
  }
}
