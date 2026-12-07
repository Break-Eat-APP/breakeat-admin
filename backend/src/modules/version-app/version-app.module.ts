import { Module } from '@nestjs/common';
import { AppSettingsModule } from '../app-settings/app-settings.module';
import { VersionAppBackofficeController, VersionAppPublicController } from './version-app.controller';
import { VersionAppService } from './version-app.service';

@Module({
  imports: [AppSettingsModule],
  controllers: [VersionAppPublicController, VersionAppBackofficeController],
  providers: [VersionAppService],
})
export class VersionAppModule {}
