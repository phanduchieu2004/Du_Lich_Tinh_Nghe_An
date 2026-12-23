import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/quan-tri-mo-dun.js';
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
} from './phuong-tien-bo-dieu-khien.js';
import { MediaService } from './phuong-tien-dich-vu.js';
import { MediaUploadService } from './phuong-tien-tai-len-dich-vu.js';
import { MediaTranscodeService } from './phuong-tien-chuyen-ma-dich-vu.js';
import { MediaNormalizationService } from './phuong-tien-chuan-hoa-dich-vu.js';
import { GoogleDriveStorageService } from './google-o-dia-luu-tru-dich-vu.js';
import { LocalMediaStorageService } from './noi-bo-phuong-tien-luu-tru-dich-vu.js';
import { UserAuthModule } from '../user-auth/nguoi-dung-xac-thuc-mo-dun.js';
import { UserOrAdminSessionGuard } from '../user-auth/nguoi-dung-or-quan-tri-phien-bo-bao-ve.js';
import { LocalMediaCatalogService } from './noi-bo-phuong-tien-danh-muc-dich-vu.js';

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
