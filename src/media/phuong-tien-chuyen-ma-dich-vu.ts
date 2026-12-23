import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import ffmpegStatic from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { stat, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import type { UploadedMediaFile } from './phuong-tien-tai-len-dich-vu.js';

type TranscodableMediaType = 'audio' | 'video';

const ffmpegPath: string | null =
  typeof ffmpegStatic === 'string' ? ffmpegStatic : null;

@Injectable()
export class MediaTranscodeService {
  async transcode(
    file: UploadedMediaFile,
    mediaType: TranscodableMediaType,
  ): Promise<UploadedMediaFile> {
    if (mediaType === 'audio') {
      const extension = extname(file.originalname).toLowerCase();
      if (extension === '.mp3' && file.mimetype.toLowerCase() === 'audio/mpeg') {
        return file;
      }
    }

    if (!ffmpegPath) {
      throw new ServiceUnavailableException(
        'Không tìm thấy FFmpeg trên môi trường chạy ứng dụng.',
      );
    }

    const outputExtension = mediaType === 'video' ? '.mp4' : '.mp3';
    const outputPath = join(
      tmpdir(),
      `media-normalized-${randomUUID()}${outputExtension}`,
    );
    const args =
      mediaType === 'video'
        ? [
            '-nostdin',
            '-hide_banner',
            '-loglevel',
            'error',
            '-y',
            '-i',
            file.path,
            '-map',
            '0:v:0',
            '-map',
            '0:a:0?',
            '-c:v',
            'libx264',
            '-preset',
            'veryfast',
            '-crf',
            '23',
            '-vf',
            'scale=trunc(iw/2)*2:trunc(ih/2)*2',
            '-pix_fmt',
            'yuv420p',
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            '-movflags',
            '+faststart',
            '-f',
            'mp4',
            outputPath,
          ]
        : [
            '-nostdin',
            '-hide_banner',
            '-loglevel',
            'error',
            '-y',
            '-i',
            file.path,
            '-map',
            '0:a:0',
            '-vn',
            '-c:a',
            'libmp3lame',
            '-b:a',
            '192k',
            '-f',
            'mp3',
            outputPath,
          ];

    try {
      await this.runFfmpeg(args);
      const outputStats = await stat(outputPath);
      if (!outputStats.isFile() || outputStats.size < 1) {
        throw new BadGatewayException(
          'FFmpeg không tạo được tệp media có dữ liệu.',
        );
      }

      const sourceExtension = extname(file.originalname);
      const baseName = sourceExtension
        ? file.originalname.slice(0, -sourceExtension.length)
        : file.originalname;
      return {
        ...file,
        path: outputPath,
        size: outputStats.size,
        mimetype: mediaType === 'video' ? 'video/mp4' : 'audio/mpeg',
        originalname: `${baseName || 'media'}${outputExtension}`,
      };
    } catch (error) {
      try {
        await unlink(outputPath);
      } catch (cleanupError) {
        if (
          typeof cleanupError !== 'object' ||
          cleanupError === null ||
          !('code' in cleanupError) ||
          cleanupError.code !== 'ENOENT'
        ) {
          throw new AggregateError(
            [error, cleanupError],
            'Chuyển đổi media thất bại và không thể dọn tệp tạm.',
          );
        }
      }
      throw error;
    }
  }

  private runFfmpeg(args: string[]): Promise<void> {
    if (!ffmpegPath) {
      throw new ServiceUnavailableException(
        'Không tìm thấy FFmpeg trên môi trường chạy ứng dụng.',
      );
    }

    return new Promise((resolve, reject) => {
      const child = spawn(ffmpegPath, args, {
        windowsHide: true,
        stdio: ['ignore', 'ignore', 'pipe'],
      });
      let stderr = '';
      if (child.stderr) {
        child.stderr.setEncoding('utf8');
        child.stderr.on('data', (chunk: string) => {
          stderr = `${stderr}${chunk}`.slice(-2000);
        });
      }
      child.once('error', () => {
        reject(
          new ServiceUnavailableException(
            'Không thể khởi chạy FFmpeg để chuyển đổi media.',
          ),
        );
      });
      child.once('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(
            new BadGatewayException(
              stderr.trim()
                ? `Không thể chuyển đổi media: ${stderr.trim()}`
                : 'Không thể chuyển đổi media sang định dạng phát trên web.',
            ),
          );
        }
      });
    });
  }
}
