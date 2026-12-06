/**
 * The made-up sample plan in `e2e/fixtures/sample-plan/` (see
 * docs/sample-plan.md), for the browser stand-in to load when the app is
 * opened with `?sample`. Development only: the shim is the sole importer,
 * and it never reaches a production build.
 */

const PREFIX = "../../../e2e/fixtures/sample-plan/";

// Each file's served URL — fetched as bytes, so the map image comes through
// unchanged alongside the JSON.
const FILES = import.meta.glob("../../../e2e/fixtures/sample-plan/**/*", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

/** Every file in the sample plan folder, by its path inside the folder. */
export async function samplePlanFiles(): Promise<[string, Uint8Array][]> {
  return Promise.all(
    Object.entries(FILES).map(async ([path, url]): Promise<[string, Uint8Array]> => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Couldn't load sample file ${path}: ${response.status}`);
      return [path.slice(PREFIX.length), new Uint8Array(await response.arrayBuffer())];
    }),
  );
}
