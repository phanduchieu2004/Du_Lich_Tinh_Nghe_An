export interface MediaTargetMatchTarget {
  targetType: 'destination' | 'artifact' | 'festival' | 'cultural-event';
  id: number;
  code: string;
  name: string;
}

export type MediaTargetMatchResult =
  | { status: 'matched'; target: MediaTargetMatchTarget }
  | { status: 'ambiguous'; targets: MediaTargetMatchTarget[] }
  | { status: 'unmatched' };

interface MatchCandidate {
  target: MediaTargetMatchTarget;
  segmentIndex: number;
  strength: number;
  nameLength: number;
}

export function matchMediaTarget(
  filePath: string,
  targets: readonly MediaTargetMatchTarget[],
): MediaTargetMatchResult {
  const segments = filePath.split(/[\\/]+/u).filter(Boolean);
  let best: MatchCandidate[] = [];

  for (const [segmentIndex, rawSegment] of segments.entries()) {
    const segment = normalizeMediaSegment(rawSegment);
    if (!segment) continue;

    for (const target of targets) {
      const name = normalize(target.name);
      const code = normalize(target.code);
      let strength = 0;

      if (code && segment === code) strength = 4;
      else if (code && (
        segment.startsWith(`${code} `) ||
        segment.includes(` ${code} `)
      )) strength = 3;

      if (name && segment === name) strength = Math.max(strength, 4);
      else if (name) {
        const partialStrength = containsNamePrefix(segment, name);
        if (partialStrength) strength = Math.max(strength, partialStrength);
        else if (containsPhrase(segment, name)) {
          strength = Math.max(strength, 2);
        } else if (containsTargetVariant(segment, name)) {
          strength = Math.max(strength, 2);
        } else if (matchesTourAlias(segment, name)) {
          strength = Math.max(strength, 2);
        }
      }

      if (!strength) continue;

      const candidate = {
        target,
        segmentIndex,
        strength,
        nameLength: name.length,
      };
      const comparison = compareCandidate(candidate, best[0]);
      if (comparison > 0) best = [candidate];
      else if (comparison === 0) best.push(candidate);
    }
  }

  const matches = [
    ...new Map(
      best.map((candidate) => [
        `${candidate.target.targetType}:${candidate.target.id}`,
        candidate.target,
      ]),
    ).values(),
  ];

  if (matches.length === 1) return { status: 'matched', target: matches[0] };
  if (matches.length > 1) return { status: 'ambiguous', targets: matches };
  return { status: 'unmatched' };
}

function containsPhrase(value: string, phrase: string): boolean {
  return ` ${value} `.includes(` ${phrase} `);
}

function normalizeMediaSegment(rawSegment: string): string {
  return normalize(
    rawSegment
      .replace(/\.[^.]+$/u, '')
      .replace(/--[a-f0-9]{8,}$/iu, '')
      .replace(/^(?:tour|bai-viet|cam-nang)[\s_-]+/iu, '')
      .replace(
        /\s+(?:1|2|3|4|5|6|7|8|9|10)\s+(?:ngay|em)(?:\s+.*)?$/iu,
        '',
      ),
  );
}

function containsTargetVariant(value: string, targetName: string): boolean {
  const compactValue = value.replace(/\s+/gu, '');
  const compactTarget = targetName.replace(/\s+/gu, '');
  if (compactTarget.length < 5) return false;
  return (
    compactValue.includes(compactTarget) ||
    compactTarget.includes(compactValue)
  );
}

function matchesTourAlias(value: string, targetName: string): boolean {
  const aliases: readonly string[] = [
    'cua lo',
    'lang sen',
    'mien tay nghe an',
    'nghe an 1 ngay',
  ];
  if (!aliases.some((alias) => value.includes(alias))) return false;

  return aliases.some((alias) => {
    if (!value.includes(alias)) return false;
    if (alias === 'cua lo') return targetName.includes('cua lo');
    if (alias === 'lang sen') return targetName.includes('lang sen');
    if (alias === 'mien tay nghe an') {
      return targetName.includes('mien tay') || targetName.includes('nghe an');
    }
    if (alias === 'nghe an 1 ngay') return targetName.includes('nghe an');
    return false;
  });
}

function containsNamePrefix(value: string, phrase: string): number {
  if (containsPhrase(value, phrase)) return 2;
  const words = phrase.split(' ').filter(Boolean);
  for (let length = words.length - 1; length >= 4; length -= 1) {
    const prefix = words.slice(0, length).join(' ');
    if (containsPhrase(value, prefix)) return 1;
  }
  return 0;
}

function compareCandidate(
  candidate: MatchCandidate,
  current: MatchCandidate | undefined,
): number {
  if (!current) return 1;
  return (
    candidate.segmentIndex - current.segmentIndex ||
    candidate.strength - current.strength ||
    candidate.nameLength - current.nameLength
  );
}

function normalize(value: string): string {
  return value
    .replace(/[Đđ]/gu, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLocaleLowerCase('en-US')
    .replace(/[^a-z0-9]+/gu, ' ')
    .trim();
}
