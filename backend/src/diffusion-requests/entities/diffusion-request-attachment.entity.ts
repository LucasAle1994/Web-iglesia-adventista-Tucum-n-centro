import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  Unique,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { DiffusionRequest } from './diffusion-request.entity';

@Entity({ name: 'diffusion_request_attachments' })
@Unique('UQ_diffusion_request_attachments_public_id', ['publicId'])
@Index('IDX_diffusion_request_attachments_request', ['request', 'createdAt'])
@Check('CK_diffusion_request_attachments_provider', '"provider" = \'cloudinary\'')
@Check('CK_diffusion_request_attachments_resource_type', '"resource_type" IN (\'image\', \'raw\')')
@Check('CK_diffusion_request_attachments_file_size', '"file_size" > 0')
export class DiffusionRequestAttachment {
  @PrimaryColumn('uuid')
  @ApiProperty({ description: 'Id.' })
  id!: string;

  @ManyToOne(() => DiffusionRequest, (request) => request.attachments, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'diffusion_request_id', foreignKeyConstraintName: 'FK_diffusion_request_attachments_request' })
  @ApiProperty({ description: 'Request.' })
  request!: DiffusionRequest;

  @Column({ type: 'varchar', length: 24, default: 'cloudinary' })
  @ApiProperty({ description: 'Provider.' })
  provider!: 'cloudinary';

  @Column({ name: 'public_id', type: 'varchar', length: 255 })
  @ApiProperty({ description: 'Public Id.' })
  publicId!: string;

  @Column({ name: 'secure_url', type: 'text' })
  @ApiProperty({ description: 'Secure Url.' })
  secureUrl!: string;

  @Column({ name: 'resource_type', type: 'varchar', length: 12 })
  @ApiProperty({ description: 'Resource Type.' })
  resourceType!: 'image' | 'raw';

  @Column({ name: 'original_name', type: 'varchar', length: 255 })
  @ApiProperty({ description: 'Original Name.' })
  originalName!: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 100 })
  @ApiProperty({ description: 'Mime Type.' })
  mimeType!: string;

  @Column({ name: 'file_size', type: 'integer' })
  @ApiProperty({ description: 'File Size.' })
  fileSize!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @ApiProperty({ description: 'Created At.' })
  createdAt!: Date;
}
