import { BadGatewayException } from '@nestjs/common';

export type ApiRecord = Record<string, unknown>;

export function requireRecord(value: unknown, label: string): ApiRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new BadGatewayException(`${label} có cấu trúc dữ liệu không hợp lệ.`);
  }
  return value as ApiRecord;
}

export function requireRecords(value: unknown, label: string): ApiRecord[] {
  if (!Array.isArray(value)) {
    throw new BadGatewayException(`${label} không trả về danh sách dữ liệu.`);
  }
  return value.map((item, index) =>
    requireRecord(item, `${label}, bản ghi ${index + 1}`),
  );
}

export function requireNestedRecords(
  value: unknown,
  fields: string[],
  label: string,
): ApiRecord[] {
  let result = value;
  for (const field of fields) {
    result = requireRecord(result, label)[field];
  }
  return requireRecords(result, label);
}

export function readPositiveInteger(
  value: unknown,
  label: string,
  defaultValue?: number,
): number {
  if (value === undefined && defaultValue !== undefined) return defaultValue;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new BadGatewayException(`${label} không hợp lệ.`);
  }
  return parsed;
}
