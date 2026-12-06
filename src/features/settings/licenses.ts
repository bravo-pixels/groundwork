import { z } from "zod";

/**
 * The open-source licenses of what this copy of Groundwork ships, written at
 * build time by `vite build` and scripts/licenses.mjs into `licenses.json`
 * (docs/going-public.md, *License notices*). Each package names its text by
 * id, since many share one.
 */
const PackageSchema = z.object({
  name: z.string(),
  version: z.string(),
  license: z.string(),
  text: z.string(),
});

const LicensesSchema = z.object({
  texts: z.record(z.string(), z.string()),
  npm: z.array(PackageSchema),
  rust: z.array(PackageSchema),
});

export type LicensedPackage = z.infer<typeof PackageSchema>;
export type Licenses = z.infer<typeof LicensesSchema>;

/** The licenses file, or `null` where there isn't one: the browser preview, which isn't a build. */
export async function loadLicenses(): Promise<Licenses | null> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}licenses.json`);
    if (!response.ok) return null;
    const parsed = LicensesSchema.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
