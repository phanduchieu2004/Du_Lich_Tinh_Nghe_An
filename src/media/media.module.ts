import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/admin.module.js';
import {
  DriveMediaController,
  AreaManagerProposalMediaUploadController,
  MediaController,
  MediaAccessGuard,
  MediaPageController,
  PublicDestinationImageController,
  PublicEventImageController,
  PublicMediaController,
  PublicPanoramaController,
} from './media.controller.js';
import { MediaService } from './media.service.js';
import { MediaUploadService } from './media-upload.service.js';
import { MediaTranscodeService } from './media-transcode.service.js';
import { MediaNormalizationService } from './media-normalization.service.js';
import { GoogleDriveStorageService } from './google-drive-storage.service.js';
import { LocalMediaStorageService } from './local-media-storage.service.js';
import { UserAuthModule } from '../user-auth/user-auth.module.js';
import { UserOrAdminSessionGuard } from '../user-auth/user-or-admin-session.guard.js';
import { LocalMediaCatalogService } from './local-media-catalog.service.js';

@Module({
  imports: [AdminModule, UserAuthModule],
  controllers: [
    MediaPageController,
    MediaController,
    PublicPanoramaController,
    PublicDestinationImageController,
    PublicEventImageController,
    PublicMediaController,
    DriveMediaController,
    AreaManagerProposalMediaUploadController,
  ],
  providers: [
    MediaService,
    MediaUploadService,
    MediaTranscodeService,
    MediaNormalizationService,
    MediaAccessGuard,
    GoogleDriveStorageService,
    LocalMediaStorageService,
    LocalMediaCatalogService,
    UserOrAdminSessionGuard,
  ],
})
export class MediaModule {}
