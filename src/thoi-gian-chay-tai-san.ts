import { existsSync } from 'node:fs';

export function resolveRuntimeAssetDirectory(
  compiledDirectory: string,
  sourceDirectory: string,
): string {
  return existsSync(compiledDirectory) ? compiledDirectory : sourceDirectory;
}
