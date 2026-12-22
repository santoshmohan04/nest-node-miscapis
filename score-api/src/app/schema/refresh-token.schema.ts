import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema()
export class RefreshToken {
  @Prop({ required: true, unique: true }) tokenHash: string;
  @Prop({ required: true, index: true }) userId: string;
  @Prop({ required: true, index: true }) sessionId: string;
  @Prop({ required: true }) expiresAt: Date;
}

export type RefreshTokenDocument = HydratedDocument<RefreshToken>;
export const RefreshTokenSchema = SchemaFactory.createForClass(RefreshToken);
RefreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
