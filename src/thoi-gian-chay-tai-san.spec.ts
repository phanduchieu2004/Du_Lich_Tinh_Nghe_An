import { join } from 'node:path';
import { resolveRuntimeAssetDirectory } from './thoi-gian-chay-tai-san.js';

describe('resolveRuntimeAssetDirectory', () => {
  it('uses the source directory when the compiled asset directory is missing', () => {
    const compiledDirectory = join(
      process.cwd(),
      'dist',
      'missing-runtime-assets-test',
    );
    const sourceDirectory = join(process.cwd(), 'src', 'views');

    expect(resolveRuntimeAssetDirectory(compiledDirectory, sourceDirectory)).toBe(
      sourceDirectory,
    );
  });

  it('prefers the compiled directory when it exists', () => {
    const compiledDirectory = join(process.cwd(), 'src', 'views');
    const sourceDirectory = join(process.cwd(), 'src', 'public');

    expect(resolveRuntimeAssetDirectory(compiledDirectory, sourceDirectory)).toBe(
      compiledDirectory,
    );
  });
});
