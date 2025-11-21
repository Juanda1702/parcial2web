import {
  CreateDateColumn,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Country } from '../../countries/entities/country.entity';

@Entity({ name: 'travel_plans' })
export class TravelPlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 3 })
  countryCode: string;

  @ManyToOne(() => Country, (c) => c.travelPlans, {
    eager: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'countryCode', referencedColumnName: 'alpha3Code' })
  country: Country;

  @Column({ length: 200 })
  title: string;

  @Column({ type: 'date' })
  startDate: string;

  @Column({ type: 'date' })
  endDate: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
