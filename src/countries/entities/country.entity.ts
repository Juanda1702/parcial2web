import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TravelPlan } from '../../travel-plans/entities/travel-plan.entity';

@Entity({ name: 'countries' })
export class Country {
  @PrimaryColumn({ length: 3 })
  alpha3Code: string;

  @Column({ length: 120 })
  name: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  region: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  subregion: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  capital: string | null;

  @Column({ type: 'integer', nullable: true })
  population: number | null;

  @Column({ type: 'varchar', nullable: true })
  flagUrl: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => TravelPlan, (plan) => plan.country)
  travelPlans: TravelPlan[];
}
