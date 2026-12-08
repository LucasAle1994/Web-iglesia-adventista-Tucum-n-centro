import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { DiffusionRequest } from './diffusion-request.entity';

@Entity({ name: 'diffusion_request_attachments' })
@Index('UQ_diffusion_request_attachments_public_id', ['publicId'], { unique: true })
@Index('IDX_diffusion_request_attachments_request', ['request', 'createdAt'])
@Check('CK_diffusion_request_attachments_provider', '"provider" = \'cloudinary\'')
@Check('CK_diffusion_request_attachments_resource_type', '"resource_type" IN (\'image\', \'raw\')')
@Check('CK_diffusion_request_attachments_file_size', '"file_size" > 0')
export class DiffusionRequestAttachment {
  @PrimaryColumn('uuid')
  id!: string;

  @ManyToOne(() => DiffusionRequest, (request) => request.attachments, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'diffusion_request_id', foreignKeyConstraintName: 'FK_diffusion_request_attachments_request' })
  request!: DiffusionRequest;

  @Column({ type: 'varchar', length: 24, default: 'cloudinary' })
  provider!: 'cloudinary';

  @Column({ name: 'public_id', type: 'varchar', length: 255 })
  publicId!: string;

  @Column({ name: 'secure_url', type: 'text' })
  secureUrl!: string;

  @Column({ name: 'resource_type', type: 'varchar', length: 12 })
  resourceType!: 'image' | 'raw';

  @Column({ name: 'original_name', type: 'varchar', length: 255 })
  originalName!: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 100 })
  mimeType!: string;

  @Column({ name: 'file_size', type: 'integer' })
  fileSize!: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
