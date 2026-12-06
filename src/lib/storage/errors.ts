import type { z } from "zod";
import { err, type StorageError, type StorageResult } from "./StorageAdapter";

/** Shared `StorageError` constructors, so `FolderAdapter` and `InMemoryAdapter` report failures identically. */

export function notFoundError(path: string): StorageError {
  return { code: "not-found", message: `Nothing exists at "${path}".`, path };
}

function invalidJsonError(path: string, cause: unknown): StorageError {
  return { code: "invalid-json", message: `"${path}" is not valid JSON.`, path, cause };
}

export function schemaError(path: string, cause: z.ZodError): StorageError {
  return {
    code: "schema-validation",
    message: `Data at "${path}" does not match the expected schema: ${cause.message}`,
    path,
    cause,
  };
}

export function ioError(path: string, cause: unknown): StorageError {
  return {
    code: "io-error",
    message: `Could not access "${path}": ${cause instanceof Error ? cause.message : String(cause)}`,
    path,
    cause,
  };
}

/** Parses `text` as JSON and validates it against `schema`, wrapping either failure as a `StorageError`. */
export function parseAndValidateJson<T>(
  path: string,
  text: string,
  schema: z.ZodType<T>,
): StorageResult<T> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (cause) {
    return err(invalidJsonError(path, cause));
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return err(schemaError(path, parsed.error));
  }
  return { ok: true, value: parsed.data };
}
