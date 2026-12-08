import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../auth/entities/user.entity';
import { Department } from '../../authorization/entities/department.entity';
import { ActivityStatus } from '../enums/activity-status.enum';
import { ActivityVisibility } from '../enums/activity-visibility.enum';

@Entity({ name: 'activities' })
@Index('IDX_activities_department_start', ['department', 'startAt'])
@Index('IDX_activities_status_start', ['status', 'startAt'])
@Check('CK_activities_status', '"status" IN (\'planned\', \'confirmed\', \'completed\', \'cancelled\')')
@Check('CK_activities_visibility', '"visibility" IN (\'internal\', \'public\')')
@Check('CK_activities_date_range', '"end_at" IS NULL OR "end_at" > "start_at"')
@Check('CK_activities_title_not_empty', 'length(trim("title")) > 0')
export class Activity {
  @PrimaryColumn('uuid')
  id!: string;

  @ManyToOne(() => Department, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'department_id', foreignKeyConstraintName: 'FK_activities_department' })
  department!: Department;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by_user_id', foreignKeyConstraintName: 'FK_activities_created_by' })
  createdBy!: User;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'responsible_user_id', foreignKeyConstraintName: 'FK_activities_responsible' })
  responsible!: User | null;

  @Column({ type: 'varchar', length: 160 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  category!: string | null;

  @Column({ name: 'start_at', type: 'timestamptz' })
  startAt!: Date;

  @Column({ name: 'end_at', type: 'timestamptz', nullable: true })
  endAt!: Date | null;

  @Column({ type: 'varchar', length: 240, nullable: true })
  location!: string | null;

  @Column({ type: 'varchar', length: 24, default: ActivityVisibility.INTERNAL })
  visibility!: ActivityVisibility;

  @Column({ type: 'varchar', length: 24, default: ActivityStatus.PLANNED })
  status!: ActivityStatus;

  @Column({ name: 'internal_notes', type: 'text', nullable: true })
  internalNotes!: string | null;

  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true })
  archivedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
