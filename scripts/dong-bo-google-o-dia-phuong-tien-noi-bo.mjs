import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/ung-dung.mo-dun.js';
import { MediaService } from '../dist/media/phuong-tien-dich-vu.js';

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});

try {
  const mediaService = app.get(MediaService, { strict: false });
  const result = await mediaService.syncDriveMediaToLocal((completed, total) => {
    if (completed === total || completed % 25 === 0) {
      console.log(`Đã xử lý ${completed}/${total} bản ghi media.`);
    }
  });

  console.log(
    `Hoàn tất: ${result.scanned} đã quét, ${result.copied} đã sao chép, ${result.skipped} đã có bản cục bộ, ${result.failures.length} lỗi.`,
  );
  for (const failure of result.failures) {
    console.error(`Media #${failure.id}: ${failure.message}`);
  }
  if (result.failures.length) process.exitCode = 1;
} finally {
  await app.close();
}
