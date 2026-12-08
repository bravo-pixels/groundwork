import { expect, test, type Page } from "@playwright/test";

/** A section's link in the sidebar — its name, whatever its status ("Soil (started)"). */
function sidebarLink(page: Page, name: string) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return page
    .getByRole("navigation", { name: "Plan sections" })
    .getByRole("link", { name: new RegExp(`^${escaped}( ?\\(.+\\))?$`) });
}

/** Opens the Resource assessments group in the sidebar, if it's closed. */
async function showAssessments(page: Page) {
  const title = page.getByRole("button", { name: /^Resource assessments/ });
  if ((await title.getAttribute("aria-expanded")) === "false") await title.click();
}

// Each test gets a fresh browser context, so the shim's localStorage-backed
// plan folder starts empty — every run begins at first launch.

// Every sidebar group folds (docs/sidebar.md). Tests start with them all open, so a section's link
// is there to click; the test of folding itself starts them closed. Set only when nothing is
// remembered yet, so a choice made during a test survives a reload.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("groundwork:nav-open") === null) {
      localStorage.setItem(
        "groundwork:nav-open",
        JSON.stringify(["property", "vision", "assessments", "plan", "monitoring", "records"]),
      );
    }
  });
});

test("first launch walks through onboarding to the plan", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome to Groundwork" })).toBeVisible();

  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByLabel("Acreage").fill("40");
  await page.getByRole("button", { name: "Continue" }).click();

  // The app opens on Overview: a new plan with only its name and acreage.
  await expect(page.getByRole("navigation", { name: "Plan sections" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Oak Hollow" })).toBeVisible();
  await expect(page.getByText("add owner name and county")).toBeVisible();
  await expect(page.getByText("No vision yet")).toBeVisible();
  await expect(page.getByText("No major goals yet")).toBeVisible();
  await expect(page.getByText("No priority actions yet.")).toBeVisible();

  await sidebarLink(page, "Vision").click();
  await expect(page.getByRole("heading", { name: "Your vision statement" })).toBeVisible();
  await expect(page.getByText("You haven't marked anything as important yet.")).toBeVisible();
});

test("leaving a page with unsaved changes asks first", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Vision").click();

  const editor = page.getByRole("textbox", { name: "Your vision statement" });
  await editor.click();
  await editor.pressSequentially("Not saved yet.");
  await sidebarLink(page, "Goals").click();

  const dialog = page.getByRole("dialog", { name: "Leave without saving?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Stay on this page" }).click();
  await expect(editor).toContainText("Not saved yet.");

  await sidebarLink(page, "Goals").click();
  await dialog.getByRole("button", { name: "Leave without saving" }).click();
  await expect(page).toHaveURL(/#\/goals$/);

  // Saved, it goes without asking.
  await sidebarLink(page, "Vision").click();
  await editor.click();
  await editor.pressSequentially("Saved this time.");
  await page.getByRole("button", { name: "Save vision statement" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await sidebarLink(page, "Goals").click();
  await expect(page).toHaveURL(/#\/goals$/);
  await expect(dialog).toHaveCount(0);
});

test("a plan with a damaged file says which, and offers a way out", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Oak Hollow" })).toBeVisible();

  // Cut property.json short, as a sync service part-way through copying it would.
  await page.evaluate(() => {
    const key = "groundwork:browser-shim-fs";
    const files = JSON.parse(localStorage.getItem(key) ?? "[]") as [string, { data?: number[] }][];
    const property = files.find(([path]) => path.endsWith("/property.json"));
    if (property) property[1].data = [...new TextEncoder().encode('{"schemaVersion": 1, "na')];
    localStorage.setItem(key, JSON.stringify(files));
  });
  await page.reload();

  await expect(page.getByRole("heading", { name: "This plan won't open" })).toBeVisible();
  await expect(page.getByText("Groundwork couldn't read your property information.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Show the file in (Finder|File Explorer|your file manager)$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open a plan folder…" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Restore from a backup…" })).toBeVisible();
});

test("property and vision survive a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Vision").click();

  const editor = page.getByRole("textbox", { name: "Your vision statement" });
  await editor.click();
  await editor.pressSequentially("Healthy oak woodland and a creek that runs clear.");
  await page.getByRole("button", { name: "Save vision statement" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("textbox", { name: "Your vision statement" })).toContainText(
    "Healthy oak woodland and a creek that runs clear.",
  );

  await sidebarLink(page, "Property").click();
  await expect(page.getByLabel("Property name")).toHaveValue("Oak Hollow");
});

test("values worksheet answers survive a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Stewardship values").click();

  await page.getByRole("radio", { name: "Reducing wildfire risk Very important" }).check();
  await page.getByLabel("Other topic 1").fill("Raising bees");
  await page.getByRole("radio", { name: "Raising bees Somewhat important" }).check();
  await page.getByRole("button", { name: "Save values" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("radio", { name: "Reducing wildfire risk Very important" })).toBeChecked();
  await expect(page.getByLabel("Other topic 1")).toHaveValue("Raising bees");
  await expect(page.getByText("1 of 17 answered.")).toBeVisible();

  // What mattered most is in view while writing the vision.
  await sidebarLink(page, "Vision").click();
  const summary = page.getByRole("region", { name: "From your stewardship values" });
  await expect(summary).toContainText("Reducing wildfire risk");
  await expect(summary).toContainText("Raising bees");
});

test("the property page holds the template's cover page and property information", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  // Onboarding asks only for the essentials.
  await expect(page.getByLabel("Legal description")).toHaveCount(0);
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();

  await sidebarLink(page, "Property").click();
  await page.getByLabel("Your name").fill("Eric and Emma Keys");
  await page.getByLabel("Year").fill("2026");
  await page.getByLabel("Season or month").selectOption({ label: "Fall" });
  await page.getByLabel("Legal description").fill("T38S R3W Sec 12, tax lot 400");
  await page.getByLabel("Home site").fill("2");
  await page.getByLabel("Forest or woodland").fill("30.5");
  await page.getByLabel("Total acreage").fill("40");
  await expect(page.getByText("Your acreage lines add up to 32.5 acres, not the 40 acres total.")).toBeVisible();
  await page.getByRole("button", { name: "Save property" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Your name")).toHaveValue("Eric and Emma Keys");
  await expect(page.getByLabel("Season or month")).toHaveValue("season:fall");
  await expect(page.getByLabel("Legal description")).toHaveValue("T38S R3W Sec 12, tax lot 400");
  await expect(page.getByLabel("Forest or woodland")).toHaveValue("30.5");
  await expect(page.getByLabel("Irrigated (pasture, crops, orchard, etc.)")).toHaveValue("");
});

test("the property description's four parts survive a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Property description").click();

  const history = page.getByRole("textbox", { name: "Background and history" });
  await history.click();
  await history.pressSequentially("Homesteaded in 1911.");
  const landscape = page.getByRole("textbox", { name: "Landscape context" });
  await landscape.click();
  await landscape.pressSequentially("Borders BLM land to the west.");
  await page.getByRole("button", { name: "Save description" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("textbox", { name: "Background and history" })).toContainText(
    "Homesteaded in 1911.",
  );
  await expect(page.getByRole("textbox", { name: "Landscape context" })).toContainText(
    "Borders BLM land to the west.",
  );
});

// A 1×1 PNG — enough to exercise choosing, saving and showing a map image.
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

test("several map images and the management zones survive a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Map and zones").click();

  // Two maps chosen at once.
  await page.locator('input[type="file"]').setInputFiles([
    { name: "aerial.png", mimeType: "image/png", buffer: TINY_PNG },
    { name: "soils.png", mimeType: "image/png", buffer: TINY_PNG },
  ]);
  const captions = page.getByLabel("Caption");
  await expect(captions).toHaveCount(2);
  await captions.nth(0).fill("Google Maps aerial, 2025");
  await captions.nth(1).fill("Web Soil Survey overlay");
  await page.getByRole("button", { name: "Move Map 2 up" }).click();
  await page.getByRole("button", { name: "Save maps" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  // A zone is added by name and filled in on its own page.
  await page.getByLabel("Add a zone").fill("North field");
  await page.getByRole("button", { name: "Add zone" }).click();
  await expect(page.getByRole("heading", { name: "North field", level: 1 })).toBeVisible();
  await page.getByLabel("Acres").fill("12");
  await page.getByLabel("Description, main uses, notes").fill("Hay, cut in June.");
  await page.getByRole("button", { name: "Save zone" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Acres")).toHaveValue("12");
  await sidebarLink(page, "Map and zones").click();
  await expect(page.getByRole("img", { name: "Web Soil Survey overlay" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Google Maps aerial, 2025" })).toBeVisible();
  await expect(page.getByLabel("Caption").nth(0)).toHaveValue("Web Soil Survey overlay");
  const row = page.getByRole("row", { name: /North field/ });
  await expect(row).toContainText("12");
  await expect(row).toContainText("Hay, cut in June.");
  await expect(page.getByText("Your zones add up to 12 acres.")).toBeVisible();

  // Removed from its page, it leaves the table.
  await row.getByRole("link", { name: "North field" }).click();
  await page.getByRole("button", { name: "Remove zone" }).click();
  await expect(page.getByText("Nothing in your plan names it.")).toBeVisible();
  await page.getByRole("button", { name: "Remove zone" }).last().click();
  await expect(page.getByText("No zones yet. Add one when you're ready.")).toBeVisible();
});

test("the Property page can add up its acreage from the zones, and keeps the typed lines", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();

  await sidebarLink(page, "Property").click();
  const fromZones = page.getByLabel("Use acres from my zones");
  await expect(fromZones).toBeDisabled();
  await page.getByLabel("Home site").fill("2");
  await page.getByLabel("Total acreage").fill("5");
  await page.getByRole("button", { name: "Save property" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.getByRole("link", { name: "Add zones first" }).click();
  await page.getByLabel("Add a zone").fill("House");
  await page.getByRole("button", { name: "Add zone" }).click();
  await page.getByLabel("Acres").fill("0.5");
  await page.getByLabel("Land type").selectOption({ label: "Home site" });
  await page.getByRole("button", { name: "Save zone" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await sidebarLink(page, "Property").click();
  // A line that can't be saved doesn't block saving once it's hidden.
  await page.getByLabel("Forest or woodland").fill("-3");
  await fromZones.check();
  await expect(page.getByText("4.5 acres aren't in a zone yet.")).toBeVisible();
  await page.getByRole("button", { name: "Save property" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  const line = page.getByRole("row", { name: /Home site/ });
  await expect(line).toContainText("0.5");
  await expect(line.getByRole("link", { name: "House" })).toBeVisible();
  await fromZones.uncheck();
  await expect(page.getByLabel("Home site")).toHaveValue("2");
  await page.getByRole("button", { name: "Save property" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Home site")).toHaveValue("2");
  await expect(page.getByLabel("Forest or woodland")).toHaveValue("");
});

test("a long line in a list wraps and grows to show all of it, without line breaks", async ({ page }) => {
  await page.goto("/?sample");
  await sidebarLink(page, "Goals").click();
  const goal = page.getByRole("textbox", { name: "Major goal 1" });
  await goal.fill("Short");
  const before = (await goal.boundingBox())!.height;
  await goal.fill("A long goal that keeps going well past the end of one line. ".repeat(4).trim());
  await goal.press("Enter");
  await expect(goal).not.toHaveValue(/\n/);
  expect((await goal.boundingBox())!.height).toBeGreaterThan(before);
  expect(await goal.evaluate((field) => field.scrollHeight <= field.clientHeight)).toBe(true);
});

test("a PDF map shows the chosen page, and remembers it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Map and zones").click();

  await page.locator('input[type="file"]').setInputFiles("e2e/fixtures/two-page-map.pdf");
  await page.getByLabel("Caption").fill("County plat");
  // The PDF renders to an image, and its two pages are offered.
  await expect(page.getByRole("img", { name: "County plat" })).toBeVisible();
  const pagePicker = page.getByLabel("Show page");
  await expect(pagePicker.locator("option")).toHaveCount(2);
  await pagePicker.selectOption("2");
  await expect(page.getByRole("img", { name: "County plat" })).toBeVisible();
  await page.getByRole("button", { name: "Save maps" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("img", { name: "County plat" })).toBeVisible();
  await expect(page.getByLabel("Show page")).toHaveValue("2");
  if (process.env.SCREENSHOT_DIR) {
    await page.getByRole("img", { name: "County plat" }).screenshot({ path: `${process.env.SCREENSHOT_DIR}/pdf-map.png` });
  }
});

test("a wildlife assessment flows from worksheet to review to summary", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();

  // Choose the guideline; it joins the sidebar.
  await sidebarLink(page, "Choose assessments").click();
  await page.getByLabel("Wildlife habitat").check();
  await page.getByRole("button", { name: "Save choices" }).click();
  await showAssessments(page);
  await sidebarLink(page, "Wildlife habitat").click();

  // Worksheet 1: one concern, one not-sure, with a note.
  await page.getByRole("link", { name: /Worksheet 1/ }).click();
  await page
    .getByRole("radio", { name: "Problem areas of invasive/noxious/pest animal or plant species Yes" })
    .check();
  await page.getByRole("radio", { name: "Wildlife trees with cavities Not sure" }).check();
  await page.getByRole("button", { name: /Add a note for Problem areas/ }).click();
  await page.getByLabel(/Note for Problem areas/).fill("Scotch broom along the north fence");
  await page.getByRole("button", { name: "Save worksheet" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  // Worksheet 2: a practice to do.
  await page.getByRole("link", { name: /Worksheet 2/ }).click();
  await page.getByRole("radio", { name: "Create brush piles (two piles per acre). Need to do" }).check();
  await page.getByRole("button", { name: "Save worksheet" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  // Review: the concern and the not-sure item are offered.
  await page.getByRole("link", { name: /Review/ }).click();
  await page.getByRole("button", { name: "Add: Problem areas of invasive/noxious/pest animal or plant species" }).click();
  await page.getByRole("button", { name: "Add: Wildlife trees with cavities" }).click();
  await page.getByLabel("Fair").check();
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  // Summary: the practice becomes a follow-up action.
  await page.getByRole("link", { name: /Summary for your plan/ }).click();
  await page.getByRole("button", { name: "Add as a follow-up: Create brush piles (two piles per acre)." }).click();
  await page.getByRole("button", { name: "Save summary" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Follow-up action 1", { exact: true })).toHaveValue("Create brush piles (two piles per acre).");
  await page.getByRole("link", { name: /Review/ }).click();
  await expect(page.getByLabel("Concern 1", { exact: true })).toHaveValue(
    "Problem areas of invasive/noxious/pest animal or plant species",
  );
  await expect(page.getByLabel("Fair")).toBeChecked();
});

test("a soil assessment has no review, a soil-type table and a soil map units box", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Choose assessments").click();
  await page.getByLabel("Soil", { exact: true }).check();
  await page.getByRole("button", { name: "Save choices" }).click();
  await showAssessments(page);
  await sidebarLink(page, "Soil").click();

  // Soil goes straight from the worksheets to the summary.
  const steps = page.getByRole("navigation", { name: "Soil steps" });
  await expect(steps.getByRole("link")).toHaveText([/About/, /Worksheet 1/, /Worksheet 2/, /Summary/]);

  await steps.getByRole("link", { name: /Worksheet 1/ }).click();
  await page.getByRole("radio", { name: "Soil surface is crusted Yes" }).check();
  await page.getByRole("button", { name: "Add a soil type" }).click();
  await page.getByLabel("NRCS soil name 1").fill("Ruch");
  await page.getByLabel("NRCS soil texture 1").fill("silty loam");
  await page.getByRole("button", { name: "Save worksheet" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await steps.getByRole("link", { name: /Summary/ }).click();
  await expect(page.getByText("Ruch, silty loam")).toBeVisible();
  await expect(page.getByText(/Worksheet 2 also asks/)).toBeVisible();
  await page.getByRole("textbox", { name: "Major soil map units" }).click();
  await page.keyboard.type("Ruch silty loam: good for orchards.");
  await page.getByRole("button", { name: "Add as a follow-up: Soil surface is crusted" }).click();
  await page.getByRole("button", { name: "Save summary" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("textbox", { name: "Major soil map units" })).toContainText("good for orchards");
  await expect(page.getByLabel("Follow-up action 1", { exact: true })).toHaveValue("Soil surface is crusted");
});

test("an economics assessment has one worksheet, written answers, links and example goals", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Choose assessments").click();
  await page.getByLabel("Pastures", { exact: true }).check();
  await page.getByLabel("Economics and enterprise", { exact: true }).check();
  await page.getByRole("button", { name: "Save choices" }).click();
  await showAssessments(page);
  await sidebarLink(page, "Economics and enterprise").click();

  // One worksheet, so it isn't numbered, and no review.
  const steps = page.getByRole("navigation", { name: "Economics and enterprise steps" });
  await expect(steps.getByRole("link")).toHaveText([/About/, /^2\. Worksheet\s*\(0\/48\)$/, /Summary/]);

  await steps.getByRole("link", { name: /Worksheet/ }).click();
  // The Pasture row links to the chosen Pastures assessment; Soil wasn't chosen, so no link.
  await expect(page.getByRole("link", { name: "pastures summary" })).toBeVisible();
  await expect(page.getByRole("link", { name: "soil summary" })).toHaveCount(0);
  await page.getByRole("radio", { name: "Pasture Yes" }).check();
  await page.getByLabel("Currently").fill("Weekends only");
  await page.getByLabel("Do you have a current business plan?").fill("Not yet");
  await page.getByRole("button", { name: "Save worksheet" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await expect(page.getByText("3 of 48 answered.")).toBeVisible();

  await steps.getByRole("link", { name: /Summary/ }).click();
  await expect(page.getByText("What are your income goals? Consider supplemental vs. whole income.")).toBeVisible();
  await page.getByRole("button", { name: "Add as a goal: Reduce maintenance costs." }).click();
  await page.getByRole("button", { name: /Add as a follow-up: Pasture/ }).click();
  await page.getByRole("button", { name: "Save summary" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Goal 1", { exact: true })).toHaveValue("Reduce maintenance costs.");
  await expect(page.getByLabel("Follow-up action 1", { exact: true })).toHaveValue("Pasture");
  await steps.getByRole("link", { name: /Worksheet/ }).click();
  await expect(page.getByLabel("Currently")).toHaveValue("Weekends only");
});

test("a plan saved the old way says what updating changes, and is read-only until updated", async ({ page }) => {
  await page.goto("/?sample");
  await expect(page.getByRole("navigation", { name: "Plan sections" })).toBeVisible();

  // Put a goal category back, as every Groundwork before 1.2 saved them (docs/migrations.md).
  await page.evaluate(() => {
    const key = "groundwork:browser-shim-fs";
    const files = JSON.parse(localStorage.getItem(key) ?? "[]") as [string, { data?: number[] }][];
    const goals = files.find(([path]) => path.endsWith("/goals.json"));
    if (goals?.[1].data) {
      const json = JSON.parse(new TextDecoder().decode(new Uint8Array(goals[1].data))) as { goals: Record<string, unknown>[] };
      json.goals[0]!.categories = ["natural-resources"];
      goals[1].data = [...new TextEncoder().encode(JSON.stringify(json))];
    }
    localStorage.setItem(key, JSON.stringify(files));
  });
  await page.reload();

  const note = page.getByRole("region", { name: "This plan needs a small update." });
  await expect(note).toBeVisible();
  await expect(note).toContainText("(natural resources)");

  await sidebarLink(page, "Goals").click();
  await page.getByRole("textbox", { name: "Major goal 1" }).press("End");
  await page.keyboard.type(" now");
  await page.getByRole("button", { name: "Save goals" }).click();
  await expect(page.getByText(/This plan needs a small update first/)).toBeVisible();

  await note.getByRole("button", { name: "Update the plan" }).click();
  await expect(note).toBeHidden();
  await expect(page.getByText(/This plan needs a small update first/)).toBeHidden();
  await page.reload();
  await expect(page.getByRole("navigation", { name: "Plan sections" })).toBeVisible();
  await expect(page.getByRole("region", { name: "This plan needs a small update." })).toBeHidden();
});

test("one list of actions: done ones go to the project record, dropped ones under the numbers", async ({ page }) => {
  await page.goto("/?sample#/actions");
  const list = page.getByRole("region", { name: "Your priority actions" });
  await expect(list.getByRole("link", { name: /^Fence the creek/ })).toBeVisible();
  await expect(list.getByRole("link", { name: "Replace the pump house roof" })).toHaveCount(0);
  await expect(list.getByRole("heading", { name: "Dropped" })).toBeVisible();
  await expect(list.getByRole("link", { name: "Build a pole barn for hay" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Other projects" })).toHaveCount(0);

  // An action's page has no priority checkbox.
  await list.getByRole("link", { name: /^Fence the creek/ }).click();
  await expect(page.getByLabel("Status")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "One of your priority actions" })).toHaveCount(0);

  // A finished project that was never planned goes straight to the record.
  await sidebarLink(page, "Project record").click();
  await expect(page.getByRole("heading", { level: 1, name: "Project record" })).toBeVisible();
  await page.getByLabel("A finished project that wasn't in your plan").fill("Patch the barn door");
  await page.getByRole("button", { name: "Record a finished project" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Patch the barn door" })).toBeVisible();
  await expect(page.getByLabel("Status")).toHaveValue("done");
  await sidebarLink(page, "Project record").click();
  await expect(page.getByRole("table")).toContainText("Patch the barn door");
});

test("?sample opens the made-up sample plan, skipping onboarding", async ({ page }) => {
  await page.goto("/?sample");
  await expect(page.getByRole("navigation", { name: "Plan sections" })).toBeVisible();
  await expect(page).not.toHaveURL(/sample/);
  await sidebarLink(page, "Property").click();
  await expect(page.getByLabel("Property name")).toHaveValue("Madrone Hollow");
  await sidebarLink(page, "Map and zones").click();
  await expect(page.getByRole("img", { name: /Property sketch/ })).toBeVisible();
  await showAssessments(page);
  await sidebarLink(page, "Economics and enterprise").click();
  await expect(page.getByRole("navigation", { name: "Economics and enterprise steps" })).toContainText("42/48");
});

test("a streams assessment rates overall condition without Good, as its paper does", async ({ page }) => {
  await page.goto("/?sample#/assessments/riparian/review");
  const overall = page.getByRole("group", { name: /overall condition of your stream/ });
  await expect(overall.getByRole("radio")).toHaveCount(4);
  await expect(overall.getByRole("radio", { name: "Fair" })).toBeChecked();
  await expect(overall.getByRole("radio", { name: "Good" })).toHaveCount(0);

  await page.goto("/?sample#/assessments/wildlife/review");
  await expect(page.getByRole("group", { name: /overall condition/ }).getByRole("radio", { name: "Good" })).toHaveCount(1);
});

test("a forests assessment prints its own practice columns and lists the main tree species", async ({ page }) => {
  await page.goto("/?sample#/assessments/forests/resource");
  await expect(page.getByRole("textbox", { name: "Tree species 1" })).toHaveValue("Douglas-fir");
  await expect(page.getByRole("table", { name: "Are any of the following potential concerns present?" })).toContainText(
    "Wildfire risk",
  );

  await page.getByRole("link", { name: /Worksheet 2/ }).click();
  const water = page.getByRole("table", { name: "Protect water quality" });
  await expect(water.getByRole("columnheader", { name: "Already present" })).toBeVisible();
  await expect(water.getByRole("columnheader", { name: "Not applicable" })).toBeVisible();
  await expect(water.getByRole("columnheader", { name: "Ongoing" })).toHaveCount(0);
});

test("a water systems review rates each system, with its own actions, which become follow-ups", async ({ page }) => {
  await page.goto("/?sample#/assessments/water/review");
  const rainwater = page.getByRole("region", { name: "Rainwater harvest" });
  const graywater = page.getByRole("region", { name: "Graywater" });
  // The paper prints no "Good".
  await expect(graywater.getByRole("radio")).toHaveCount(4);
  await expect(graywater.getByRole("radio", { name: "Good" })).toHaveCount(0);

  // Each system offers only its own worksheet answers.
  await expect(rainwater.getByRole("button", { name: /^Add: / })).toHaveCount(1);
  await rainwater.getByRole("button", { name: "Add: Does the quantity of available rainwater match needs?: No" }).click();
  await graywater.getByRole("radio", { name: "Not sure" }).check();
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(rainwater.getByLabel("Rainwater harvest action 2", { exact: true })).toHaveValue(
    "Does the quantity of available rainwater match needs?: No",
  );
  await expect(graywater.getByRole("radio", { name: "Not sure" })).toBeChecked();

  await page.getByRole("link", { name: /Summary for your plan/ }).click();
  await expect(page.getByText("Graywater: not sure")).toBeVisible();
  await page
    .getByRole("button", { name: "Add as a follow-up: Does the quantity of available rainwater match needs?: No" })
    .click();
  await expect(page.getByLabel("Follow-up action 6", { exact: true })).toHaveValue(
    "Does the quantity of available rainwater match needs?: No",
  );
});

test("a wildfire summary offers its “Not sure” rows as things to find out", async ({ page }) => {
  await page.goto("/?sample#/assessments/wildfire/summary");
  const notSure = page.getByText("Rows you marked “Not sure”").locator("..");
  // Seven rows are "Not sure"; the bridge is already a follow-up.
  await expect(notSure.getByRole("button", { name: /^Add as a follow-up: / })).toHaveCount(6);
  await notSure.getByRole("button", { name: "Add as a follow-up: Eaves are boxed" }).click();
  await expect(page.getByLabel("Follow-up action 5", { exact: true })).toHaveValue("Find out: Eaves are boxed");
  await expect(notSure.getByRole("button", { name: /^Add as a follow-up: / })).toHaveCount(5);

  // Other guidelines without a review don't offer them.
  await page.goto("/?sample#/assessments/soils/summary");
  await expect(page.getByText("Rows you marked “Not sure”")).toHaveCount(0);
});

test("goals come from the assessments, and a follow-up becomes an action whose status shows on its Summary", async ({ page }) => {
  await page.goto("/?sample#/goals");
  await expect(page.getByLabel("Major goal 5", { exact: true })).toHaveValue("Grow most of our own vegetables and fruit");
  await page.getByRole("button", { name: "Add as a major goal: Safe drinking water, tested every year" }).click();
  await expect(page.getByLabel("Major goal 6", { exact: true })).toHaveValue("Safe drinking water, tested every year");
  // Past five, a note — never a limit.
  await expect(page.getByText("The plan suggests three to five major goals")).toBeVisible();
  await page.getByRole("button", { name: "Save goals" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await sidebarLink(page, "Priority actions").click();
  await page.getByRole("button", { name: "Make it an action: Soil test the pasture this fall" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Soil test the pasture this fall" })).toBeVisible();
  await page.getByLabel("Who will do it").fill("Alex");
  await page.getByLabel("Status").selectOption("in-progress");
  await page.getByRole("button", { name: "Add a step" }).click();
  await page.getByLabel("Step 1", { exact: true }).fill("Order a kit from the lab");
  await page.getByRole("button", { name: "Save action" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Who will do it")).toHaveValue("Alex");
  await expect(page.getByLabel("Step 1", { exact: true })).toHaveValue("Order a kit from the lab");

  // No ?sample here: that would load the sample afresh, losing the new action.
  await page.goto("/#/assessments/pastures/summary");
  await expect(page.getByRole("link", { name: "Soil test the pasture this fall" })).toBeVisible();
  await expect(page.getByText("· in progress")).toBeVisible();

  // Another follow-up can join an existing action.
  await sidebarLink(page, "Priority actions").click();
  await page
    .getByLabel("Add to an existing action: Take fertility samples from the garden and each paddock")
    .selectOption({ label: "Soil test the pasture this fall" });
  await expect(page.getByRole("button", { name: /Make it an action: Take fertility samples/ })).toHaveCount(0);

  // Done, with what actually happened, it leaves the list for the project record — newest first.
  await sidebarLink(page, "Project record").click();
  const record = page.getByRole("table");
  await expect(record.getByRole("row")).toHaveCount(3);
  await sidebarLink(page, "Priority actions").click();
  await page.getByRole("region", { name: "Your priority actions" }).getByRole("link", { name: "Soil test the pasture this fall" }).click();
  // Choosing Done fills in Finished with this month, and shows cost and notes; it can be corrected.
  await expect(page.getByLabel("Cost ($)")).toHaveCount(0);
  await page.getByLabel("Status").selectOption("done");
  const finished = page.getByRole("group", { name: "Finished" });
  await expect(finished.getByLabel("Year")).toHaveValue(String(new Date().getFullYear()));
  await finished.getByLabel("Year").fill("2026");
  await finished.getByLabel(/Season or month/).selectOption({ label: "November" });
  await page.getByLabel("Cost ($)").fill("45");
  await page.getByRole("region", { name: "For your project record" }).getByLabel("Notes", { exact: true }).fill("pH 6.1; add lime next fall.");
  await page.getByRole("button", { name: "Save action" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await sidebarLink(page, "Priority actions").click();
  await expect(page.getByRole("region", { name: "Your priority actions" }).getByRole("link", { name: "Soil test the pasture this fall" })).toHaveCount(0);
  await sidebarLink(page, "Project record").click();
  await expect(record.getByRole("row")).toHaveCount(4);
  await expect(record.getByRole("row").nth(1)).toContainText("Soil test the pasture this fall");
  await expect(record.getByRole("row").nth(1)).toContainText("$45");
});

test("an action is monitored with a before and after pair, a photo point and a log", async ({ page }) => {
  await page.goto("/?sample#/project-record");
  await page.getByRole("link", { name: "Replace the pump house roof" }).first().click();
  const monitoring = page.getByRole("region", { name: "Monitoring", exact: true });
  await expect(monitoring.getByText("Before · April 20, 2026")).toBeVisible();
  await expect(monitoring.getByText("After · June 2, 2026")).toBeVisible();
  await expect(monitoring.getByLabel("Photo notes")).toHaveValue("Both from the well cap, facing the door.");

  // The pair comes from the action's photo point, and the action's photos have no marks of their own.
  await expect(monitoring.getByRole("link", { name: "Pump house" }).first()).toBeVisible();
  await expect(monitoring.getByRole("group", { name: /Before or after/ })).toHaveCount(0);

  // The before opens larger, to look only, and steps through the point's photos to the after.
  await monitoring.getByRole("button", { name: "Open the before photo from Pump house larger" }).click();
  const larger = page.getByRole("dialog");
  await expect(larger.getByRole("heading", { name: "April 20, 2026" })).toBeVisible();
  await expect(larger.getByRole("button", { name: "Edit photo details" })).toHaveCount(0);
  await larger.getByRole("button", { name: "Next photo" }).click();
  await expect(larger.getByRole("heading", { name: "June 2, 2026" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(larger).toHaveCount(0);

  // Watched from a second photo point, which leaves the pair alone, and a new visit at the top of the log.
  await monitoring.getByLabel("Watch from a photo point").selectOption({ label: "North gate" });
  await monitoring.getByRole("button", { name: "Add point" }).click();
  await monitoring.getByRole("button", { name: "Add a visit" }).click();
  await monitoring.getByLabel("How are things looking?").first().fill("Moss gone; gutter clear.");
  await page.getByRole("button", { name: "Save action" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(monitoring.getByRole("link", { name: "North gate" })).toBeVisible();
  await expect(monitoring.getByText("Before · April 20, 2026")).toBeVisible();
  await expect(monitoring.getByLabel("How are things looking?")).toHaveCount(3);
  await expect(monitoring.getByLabel("How are things looking?").first()).toHaveValue("Moss gone; gutter clear.");

  // The point names the action it watches; the record shows the last visit.
  await monitoring.getByRole("link", { name: "North gate" }).click();
  await expect(page.getByRole("link", { name: "Replace the pump house roof" })).toBeVisible();
  await page.goto("/#/project-record");
  await expect(page.getByRole("table").getByText(/^Last monitored /).first()).toBeVisible();
});

test("an action with no photo point gets one from the Photos page, which gives its before and after", async ({ page }) => {
  await page.goto("/?sample#/actions/action-well-test");
  const monitoring = page.getByRole("region", { name: "Monitoring", exact: true });
  await expect(monitoring.getByText("No photo point yet.")).toHaveCount(2);

  await monitoring.getByRole("link", { name: "Add a photo point on the Photos page" }).click();
  await expect(page.getByText(/It will look over Home site and garden\. It will give “Test the well/)).toBeVisible();
  await page.getByLabel("New photo point").fill("Well head");
  await page.getByRole("button", { name: "Add photo point" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Well head" })).toBeVisible();
  await expect(page.getByText("Looks over Home site and garden")).toBeVisible();
  await expect(page.getByRole("link", { name: /Test the well/ })).toBeVisible();

  await page.reload();
  await page.getByRole("link", { name: /Test the well/ }).click();
  await expect(monitoring.getByRole("link", { name: "Well head" })).toBeVisible();
  await expect(monitoring.getByText("Add the before photo on the point's page.")).toBeVisible();
});

test("an annual review looks back on the year, turns maintenance into an action and picks the year's focus", async ({ page }) => {
  await page.goto("/?sample");
  await sidebarLink(page, "Annual review").click();
  await page.getByRole("link", { name: "2026", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Review of 2026" })).toBeVisible();

  // The year at a glance comes from the plan: the pump house roof was finished and monitored.
  const glance = page.getByRole("region", { name: "2026 at a glance" });
  await expect(glance.getByRole("link", { name: "Replace the pump house roof" }).first()).toBeVisible();
  await glance.getByRole("button", { name: "Make it an action: Clear fir needles out of the gutter each fall." }).click();
  await expect(glance.getByText("Made into an action")).toBeVisible();

  // Look over the assessments too, and focus on the house strip as well.
  await page.getByRole("checkbox", { name: "Resource assessments" }).check();
  await page.getByRole("checkbox", { name: "Clear a 5-foot noncombustible strip around the house" }).check();
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Resource assessments" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Clear fir needles out of the gutter each fall." })).toBeVisible();
  await sidebarLink(page, "Priority actions").click();
  await expect(page.getByText(/focus for 2027/)).toHaveCount(3);

  // Deleted, the year can be reviewed afresh.
  await page.goto("/#/review/2026");
  await page.getByRole("button", { name: "Delete review" }).click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Annual review" })).toBeVisible();
  await page.getByRole("link", { name: "Review 2026" }).click();
  await page.getByRole("button", { name: "Save review" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.goto("/#/review");
  await expect(page.getByRole("list", { name: "Your reviews" }).getByRole("listitem")).toHaveCount(1);
});

test("field notes are added, searched, filtered, edited and shown where they belong", async ({ page }) => {
  await page.goto("/?sample");
  await sidebarLink(page, "Field notes").click();
  await expect(page.getByRole("heading", { level: 1, name: "Field notes" })).toBeVisible();
  await expect(page.getByText("6 notes", { exact: true })).toBeVisible();

  // A new note, dated today, about the pasture and wildlife — it opens to add photos.
  const add = page.getByRole("region", { name: "Add a note" });
  await add.getByLabel("What you saw").fill("Red-tailed hawk hunting voles over the pasture.");
  await add.getByLabel("Irrigated pasture (zone)").check();
  await add.getByLabel("Wildlife habitat").check();
  await add.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("7 notes", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save note" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add photos" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();

  // Search needs every word, in any order, ignoring case; the place filter narrows further.
  const search = page.getByLabel("Search notes");
  await search.fill("PASTURE hawk");
  await expect(page.getByText("1 of 7 notes")).toBeVisible();
  await search.fill("the");
  await page.getByLabel("Where", { exact: true }).selectOption({ label: "Wildlife habitat" });
  await expect(page.getByText("2 of 7 notes")).toBeVisible();
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByText("7 notes", { exact: true })).toBeVisible();

  // Edited, it keeps the change after a reload.
  await page.getByRole("button", { name: /^Edit the note of / }).first().click();
  await page.getByRole("region", { name: "Your notes" }).getByLabel("What you saw").fill("Red-tailed hawk hunting voles over the pasture, twice.");
  await page.getByRole("button", { name: "Save note" }).click();
  await page.reload();
  await expect(page.getByText("Red-tailed hawk hunting voles over the pasture, twice.")).toBeVisible();

  // A place link leads away; Back returns to the same search.
  await page.getByLabel("Search notes").fill("creek dry");
  await expect(page.getByText("1 of 7 notes")).toBeVisible();
  await page.getByRole("link", { name: "Creek crossing (photo point)" }).click();
  await expect(page).toHaveURL(/#\/photos\/point-creek$/);
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Search notes")).toHaveValue("creek dry");
  await expect(page.getByText("1 of 7 notes")).toBeVisible();

  // A note shown elsewhere links straight to it.
  await page.goto("/#/photos/point-creek");
  await page.getByRole("region", { name: "Field notes" }).getByRole("link", { name: "July 3, 2026" }).click();
  await expect(page).toHaveURL(/note=note-creek-dry/);
  await expect(page.locator("#note-note-creek-dry")).toBeInViewport();

  // It shows on the Wildlife summary, and the photo on the oak note names it.
  await page.goto("/#/assessments/wildlife/summary");
  await expect(page.getByRole("region", { name: "Field notes" }).getByText(/Red-tailed hawk/)).toBeVisible();
  await page.goto("/#/photos");
  await expect(page.getByText("Field note, August 14, 2026")).toBeVisible();
});

test("contacts are searched, added, edited and named on actions", async ({ page }) => {
  await page.goto("/?sample");
  await sidebarLink(page, "Contacts").click();
  const cards = page.getByRole("list", { name: "Contacts" }).locator("> li");
  await expect(cards).toHaveCount(5);
  await expect(cards.first()).toContainText("Anna Example");

  // Search every field for every word; the kind filter narrows further.
  await page.getByLabel("Search contacts").fill("swcd cost-share");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Dale Example");
  await expect(cards.first().getByRole("link", { name: /Fence the creek/ })).toBeVisible();
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(cards).toHaveCount(5);
  await page.getByLabel("Kind", { exact: true }).selectOption({ label: "Neighbor" });
  await expect(cards).toHaveCount(1);
  await page.getByRole("button", { name: "Clear" }).click();

  // A new contact, then an edit.
  await page.getByRole("button", { name: "Add a contact" }).click();
  await page.getByLabel("Name").fill("Sam Fencer");
  await page.getByLabel("Role").fill("Fence contractor");
  await page.getByLabel("Kind", { exact: true }).nth(0).selectOption({ label: "Professional or contractor" });
  await page.getByRole("button", { name: "Add contact" }).click();
  await expect(cards).toHaveCount(6);
  await page.getByRole("button", { name: "Edit Sam Fencer" }).click();
  await page.getByLabel("Phone").fill("541-555-0111");
  await page.getByRole("button", { name: "Save contact" }).click();
  await expect(page.getByText("541-555-0111")).toBeVisible();

  // Named on an action, the contact shows there and the card lists the action.
  await sidebarLink(page, "Priority actions").click();
  await page.getByRole("link", { name: "Fence the creek through the pasture and move cattle to an off-channel trough" }).first().click();
  await expect(page.getByRole("list", { name: "Contacts on this action" })).toContainText("Dale Example");
  await page.getByLabel("Add a contact").selectOption({ label: "Sam Fencer" });
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("button", { name: "Save action" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await sidebarLink(page, "Contacts").click();
  await page.getByLabel("Search contacts").fill("fencer");
  await expect(cards.first().getByRole("link", { name: /Fence the creek/ })).toBeVisible();
});

test("references gather every link by section; program links can be corrected, retired and restored", async ({ page }) => {
  await page.goto("/?sample#/assessments/wildfire");
  await page.getByRole("link", { name: "see them in References" }).click();
  await expect(page).toHaveURL(/section=assessment:wildfire/);
  const wildfire = page.getByRole("region", { name: "Wildfire preparedness" });
  await expect(page.getByRole("region", { name: "Your plan" })).toHaveCount(0);
  await expect(wildfire.getByText("(you changed this link)")).toBeVisible();

  // Retire a program link, then restore it.
  await wildfire.getByRole("button", { name: /^Edit: Citizen Fire Academy/ }).click();
  await wildfire.getByRole("button", { name: "Retire — it no longer works" }).click();
  await expect(wildfire.getByText("Retired links (1)")).toBeVisible();
  await wildfire.getByText("Retired links (1)").click();
  await wildfire.getByRole("button", { name: /^Edit: Citizen Fire Academy/ }).click();
  await wildfire.getByRole("button", { name: "Restore the original" }).click();
  await expect(wildfire.getByText(/Retired links/)).toHaveCount(0);

  // A reference of your own, found by search.
  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("button", { name: "Add a reference" }).click();
  await page.getByLabel("Title").fill("Firewise USA");
  await page.getByLabel(/Web address/).fill("https://www.nfpa.org/firewise");
  await page.getByLabel("Section", { exact: true }).nth(0).selectOption({ label: "Wildfire preparedness" });
  await page.getByRole("button", { name: "Add reference" }).click();
  await page.getByLabel("Search references").fill("firewise");
  await expect(page.getByRole("region", { name: "Wildfire preparedness" }).getByText("(yours)")).toBeVisible();

  // Resources: the bibliography, searchable, and a link can be added where there was none.
  await sidebarLink(page, "Resources").click();
  await page.getByLabel("Search resources").fill("sudden oak");
  await expect(page.getByRole("button", { name: /^Copy citation:/ })).toHaveCount(1);
  await page.getByRole("button", { name: "Edit link: Sudden Oak Death: Prevention, Recognition, Restoration" }).click();
  await page.getByLabel("Web address").fill("https://catalog.extension.oregonstate.edu/example");
  await page.getByRole("button", { name: "Save correction" }).click();
  await expect(page.getByRole("link", { name: "https://catalog.extension.oregonstate.edu/example" })).toBeVisible();
  await expect(page.getByText("(you changed this link)")).toBeVisible();
});

test("attachments are copied in, searched by their PDF text, shown, edited and deleted", async ({ page }) => {
  await page.goto("/?sample");
  await sidebarLink(page, "Attachments").click();
  const files = page.getByRole("list", { name: "Files" }).locator("> li");
  await expect(files).toHaveCount(3);

  // A PDF added again: its text is read on the way in, so a word inside it finds it.
  await page.locator('input[type="file"]').setInputFiles(
    "e2e/fixtures/sample-plan/properties/sample-property/attachments/2019-06 Warranty deed d7e3.pdf",
  );
  await expect(page.getByText("1 file added.")).toBeVisible();
  await expect(files).toHaveCount(4);
  await page.getByLabel("Search files").fill("grantor");
  await expect(page.getByText("2 of 4 files")).toBeVisible();
  await expect(files.first()).toContainText("Grantor: Pat Seller");

  // Opened, it shows in the app; its details are edited; then it's deleted.
  await files.first().getByRole("button").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("img", { name: /page 1/ })).toBeVisible();
  await dialog.getByRole("button", { name: "Edit details" }).click();
  await dialog.getByLabel("Title").fill("Deed copy");
  await dialog.getByLabel("Category").selectOption({ label: "Deeds and legal" });
  await dialog.getByRole("button", { name: "Save details" }).click();
  await expect(dialog.getByRole("heading", { name: "Deed copy" })).toBeVisible();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await dialog.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page.getByText("1 of 3 files")).toBeVisible();

  // The list view, remembered after a reload; and the well test is on its action.
  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("button", { name: "List" }).click();
  await expect(page.getByRole("table")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("table")).toBeVisible();
  await page.goto("/#/actions/action-well-test");
  await expect(page.getByRole("region", { name: "Attachments" }).getByRole("button", { name: "Well water test", exact: true })).toBeVisible();
});

test("the sidebar groups the plan's parts, each a dropdown, with choosing assessments as an entry", async ({ page }) => {
  await page.goto("/?sample");
  const nav = page.getByRole("navigation", { name: "Plan sections" });
  // Titles are upper-cased by CSS only; their text stays readable.
  await expect(nav.locator("button[id^=nav-]")).toHaveText([
    "Your property",
    "Your vision",
    "Resource assessments",
    "Your plan",
    "Monitoring",
    "Records",
  ].map((title) => new RegExp(`^${title}`)));
  await expect(nav.getByRole("list", { name: "Your plan" }).getByRole("link")).toHaveText([/^Goals/, /^Priority actions/, "Timeline", "Project record"]);
  await expect(nav.getByRole("list", { name: "Monitoring" }).getByRole("link")).toHaveText(["Photos", "Field notes", /^Annual review/]);
  await expect(nav.getByRole("list", { name: "Records" }).getByRole("link")).toHaveText(["Contacts", "References", "Attachments", "Resources"]);
  await expect(nav.getByRole("list", { name: /^Resource assessments/ }).getByRole("link")).toHaveCount(9);

  // Start with every group closed: a closed group shows one combined marker.
  await page.evaluate(() => localStorage.setItem("groundwork:nav-open", "[]"));
  await page.reload();
  const records = nav.getByRole("list", { name: "Records" });
  await expect(records).toHaveCount(0);
  await expect(nav.getByRole("button", { name: /^Your property \((done|started|not started)\)$/ })).toBeVisible();
  await expect(nav.getByRole("button", { name: "Records" })).toBeVisible();
  // A title opens its group, and the choice is remembered.
  await nav.getByRole("button", { name: "Records" }).click();
  await expect(records.getByRole("link")).toHaveCount(4);
  await page.reload();
  await expect(records.getByRole("link")).toHaveCount(4);
  await nav.getByRole("button", { name: "Records" }).click();
  await expect(records).toHaveCount(0);
  // On a page, its group is open…
  await page.goto("/#/assessments/forests");
  const assessments = nav.getByRole("list", { name: /^Resource assessments/ });
  await expect(assessments.getByRole("link")).toHaveCount(9);
  await expect(assessments.getByRole("link").first()).toHaveText(/^Choose assessments/);
  // …and can still be closed there, staying closed while another group opens and closes.
  await nav.getByRole("button", { name: /^Resource assessments/ }).click();
  await expect(assessments).toHaveCount(0);
  await nav.getByRole("button", { name: "Records" }).click();
  await expect(records.getByRole("link")).toHaveCount(4);
  await expect(assessments).toHaveCount(0);
  await nav.getByRole("button", { name: "Records" }).click();
  await expect(assessments).toHaveCount(0);
});

test("a guideline's links open outside the app", async ({ page }) => {
  // Answer for the catalog, so the test doesn't depend on the network.
  await page.context().route("https://catalog.extension.oregonstate.edu/**", (route) => route.fulfill({ body: "EM 9245" }));
  await page.goto("/?sample#/assessments/forests");
  const popup = page.waitForEvent("popup");
  await page.getByRole("link", { name: /^EM 9245, Forests and Woodlands/ }).click();
  await expect(await popup).toHaveURL("https://catalog.extension.oregonstate.edu/em9245");
  // The app itself stays where it was.
  await expect(page).toHaveURL(/#\/assessments\/forests$/);
});

test("added suggestions move into the list above them, and lines can be dragged", async ({ page }) => {
  await page.goto("/?sample#/assessments/pastures/summary");
  const grazingPlan = page.getByRole("button", { name: /^Add as a follow-up: Implement a management-intensive/ });

  // The sample's three follow-ups came from practices, so those practices aren't offered again.
  await expect(page.getByLabel("Follow-up action 1", { exact: true })).toHaveValue(
    "Write a simple grazing plan for the three paddocks",
  );
  await expect(grazingPlan).toHaveCount(0);
  await expect(page.getByText("3 of these are in your list above.")).toBeVisible();

  // Removing a line brings its suggestion back.
  await page.getByRole("button", { name: "Remove Follow-up action 1" }).click();
  await expect(grazingPlan).toHaveCount(1);
  await expect(page.getByText("2 of these are in your list above.")).toBeVisible();

  // Drag the second line above the first.
  const handles = page.locator("[data-drag-handle]");
  await handles.nth(1).dragTo(page.getByLabel("Follow-up action 1", { exact: true }));
  await expect(page.getByLabel("Follow-up action 1", { exact: true })).toHaveValue("Soil test the pasture this fall");
  await expect(page.getByLabel("Follow-up action 2", { exact: true })).toHaveValue("Replace the old barbed-wire cross fence");
});

test("Overview shows the plan at a glance, and the sidebar shows each section's status", async ({ page }) => {
  await page.goto("/?sample");
  await expect(page.getByRole("heading", { name: "Madrone Hollow" })).toBeVisible();
  await expect(page.getByText("38 acres · Jackson County · Sam and Alex Example · plan Fall 2026")).toBeVisible();
  await expect(page.getByRole("img", { name: /Property sketch/ })).toBeVisible();
  await expect(page.getByText(/^“In ten years Madrone Hollow/)).toBeVisible();

  const plan = page.getByRole("region", { name: "Your plan" });
  await expect(plan.getByRole("link", { name: /Property description.*4 of 4 parts/ })).toBeVisible();
  await expect(plan.getByRole("link", { name: /Economics and enterprise.*worksheet 42 of 48/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "Major goals" }).getByRole("listitem")).toHaveCount(5);
  // The five planned or in progress; not the done well test or roof, nor the dropped barn. 18 of the 26 follow-ups aren't actions yet.
  const toDo = page.getByRole("region", { name: "Priority actions to do" });
  await expect(toDo.getByRole("listitem")).toHaveCount(5);
  await expect(toDo).toContainText("18 follow-ups from your assessments aren't actions yet");

  // The sidebar says the same, in words for screen readers.
  await showAssessments(page);
  await expect(sidebarLink(page, "Economics and enterprise")).toHaveAccessibleName(/\(started\)$/);
  await expect(sidebarLink(page, "Vision")).toHaveAccessibleName(/\(done\)$/);

  await plan.getByRole("link", { name: /Stewardship values/ }).click();
  await expect(page).toHaveURL(/#\/values$/);
});

test("the whole plan prints in the template's order, with a worksheet appendix on request", async ({ page }) => {
  await page.goto("/?sample");
  await page.getByRole("link", { name: "Print plan" }).click();
  await expect(page.getByRole("heading", { name: "Print your plan" })).toBeVisible();
  await expect(page).toHaveTitle("Madrone Hollow — Land Steward Property Management Plan");

  // One sheet per section, in the template's order: pp. 1–5, then each chosen guideline's summary.
  const sheets = page.locator("section.plan-paper > h2");
  await expect(sheets).toHaveText([
    "Land Steward Property Management Plan",
    "Property information",
    "Property map and management zones",
    "Property description",
    "Long-term vision",
    /^Forests and Woodlands/,
    /^The Home Ignition Zone/,
    /^Wildlife Habitat/,
    /^Streams and Riparian Areas/,
    /^Soil/,
    /^Pastures/,
    /^Water Systems/,
    /^Economics/,
    "Major goals",
    "Priority actions/objectives",
    "Priority action plan",
    "Project record",
    // pp. 14–15 for each action in progress or done: the creek fencing, the well test, the pump house roof.
    "Project photo monitoring",
    "Project monitoring information sheet",
    "Project photo monitoring",
    "Project monitoring information sheet",
    "Project photo monitoring",
    "Project monitoring information sheet",
    // The sample's lane clearing is in progress, so it has monitoring sheets too.
    "Project photo monitoring",
    "Project monitoring information sheet",
    "Annual review: 2026",
    "Field notes",
    "Contacts",
    "Photo point: North gate",
    "Photo point: Creek crossing",
    "Photo point: Pump house",
  ]);
  await expect(page.getByRole("img", { name: /Property sketch/ })).toBeVisible();
  // The sample's photos print too: the description's old prints, and each point's before and after (and again in its timeline).
  await expect(page.getByRole("img", { name: /The pear orchard below the house/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /After thinning around the oak/ }).first()).toBeVisible();

  // Worksheets print only when asked for, after the plan. The boxes follow
  // the page's address, which updates a moment after the click.
  await page.getByRole("checkbox", { name: "Soil worksheets" }).click();
  await expect(page.getByRole("checkbox", { name: "Soil worksheets" })).toBeChecked();
  await expect(page).toHaveURL(/worksheets=soils$/);
  await expect(sheets.last()).toHaveText("Soil: worksheets");
  await page.getByRole("checkbox", { name: "Cover page" }).click();
  await expect(page.getByRole("checkbox", { name: "Cover page" })).not.toBeChecked();
  await expect(sheets.first()).toHaveText("Property information");

  // A real paginated print, kept with the test results for looking over.
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { name: "Print your plan" })).toBeHidden();
  await page.pdf({ path: test.info().outputPath("plan.pdf"), preferCSSPageSize: true });
});

test("a section prints on its own, with lines to write on where it's blank", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();

  await sidebarLink(page, "Vision").click();
  await page.getByRole("link", { name: "Print this section" }).click();
  await expect(page).toHaveURL(/#\/print\?sections=vision$/);
  await expect(page.locator("section.plan-paper > h2")).toHaveText(["Long-term vision"]);
  await expect(page.getByText("Not filled in")).toHaveCount(1);
  await expect(page.getByText(/Your five-to-10-year vision/)).toBeVisible();
  await expect(page.getByRole("img", { name: "Personal residence (my home), Very important: not chosen" })).toBeVisible();

  await page.getByRole("link", { name: "Back to your plan" }).click();
  await expect(page.getByRole("heading", { name: "Oak Hollow" })).toBeVisible();
});

test("photos are added, dated, placed and deleted, and survive a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Photos").click();
  await expect(page.getByText("No photos yet")).toBeVisible();

  // Two photos chosen at once, and a file that isn't a photo.
  await page.locator('input[type="file"]').setInputFiles([
    { name: "barn scan.png", mimeType: "image/png", buffer: TINY_PNG },
    { name: "creek.png", mimeType: "image/png", buffer: TINY_PNG },
    { name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("not a photo") },
  ]);
  await expect(page.getByText("2 photos added. notes.txt isn't a JPEG, PNG or HEIC photo.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Not placed yet" }).getByRole("button")).toHaveCount(2);

  // An old print: dated only by its year, and placed in the property description.
  await page.getByRole("button", { name: /Photo, date not known/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Edit photo details" }).click();
  await dialog.getByLabel("Year").fill("1952");
  await dialog.getByLabel("Caption").fill("The barn the year it was built");
  await dialog.getByLabel("Property description").check();
  await dialog.getByRole("button", { name: "Save photo details" }).click();
  await expect(dialog.getByRole("heading", { name: "1952" })).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Property description" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.reload();
  await expect(page.getByRole("heading", { name: "1952" })).toBeVisible();
  await expect(page.getByText("Property description", { exact: true })).toBeVisible();

  // A place clicked shows only its photos; so do the ones not placed yet.
  const places = page.getByRole("group", { name: "Places" });
  await places.getByRole("button", { name: "Property description · 1" }).click();
  await expect(page.getByRole("region", { name: "Not placed yet" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /The barn the year it was built/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Photo, date not known/ })).toHaveCount(0);
  await places.getByRole("button", { name: "Property description · 1" }).click();
  await places.getByRole("button", { name: "Not placed yet · 1" }).click();
  await expect(page.getByRole("button", { name: /The barn the year it was built/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Photo, date not known/ })).toHaveCount(1);
  await page.getByRole("button", { name: "Show all" }).click();

  // Deleting says where the photo is used first.
  await page.getByRole("button", { name: /The barn the year it was built/ }).click();
  await dialog.getByRole("button", { name: "Delete photo" }).click();
  await expect(dialog.getByText("It's in Property description.")).toBeVisible();
  await dialog.getByRole("button", { name: "Delete photo" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "1952" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Not placed yet" }).getByRole("button")).toHaveCount(1);
});

test("photo tags narrow and arrange the Photos page, and a point takes photos already in the plan", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Photos").click();
  await page.locator('input[type="file"]').setInputFiles([
    { name: "a.png", mimeType: "image/png", buffer: TINY_PNG },
    { name: "b.png", mimeType: "image/png", buffer: TINY_PNG },
  ]);
  await expect(page.getByText("2 photos added.")).toBeVisible();

  // Tags are typed in the photo; a tag already used is offered, in any capitals.
  const dialog = page.getByRole("dialog");
  const tagPhoto = async (caption: string, typed: string[]) => {
    await page.getByRole("button", { name: /^Photo, date not known/ }).first().click();
    await dialog.getByRole("button", { name: "Edit photo details" }).click();
    await dialog.getByLabel("Caption").fill(caption);
    for (const tag of typed) {
      await dialog.getByRole("textbox", { name: "Tags" }).fill(tag);
      await dialog.getByRole("textbox", { name: "Tags" }).press("Enter");
    }
    await dialog.getByRole("button", { name: "Save photo details" }).click();
    await expect(dialog.getByRole("button", { name: "Edit photo details" })).toBeVisible();
    await page.keyboard.press("Escape");
  };
  await tagPhoto("Deer at the salt lick", ["Wildlife", "deer"]);
  await page.getByRole("button", { name: /^Photo, date not known/ }).first().click();
  await dialog.getByRole("button", { name: "Edit photo details" }).click();
  await dialog.getByLabel("Caption").fill("Gully after the storm");
  await dialog.getByRole("textbox", { name: "Tags" }).fill("wil");
  await dialog.getByRole("button", { name: "Wildlife · 1" }).click();
  await dialog.getByRole("textbox", { name: "Tags" }).fill("erosion");
  // Saved without Return: what's typed is still added.
  await dialog.getByRole("button", { name: "Save photo details" }).click();
  await expect(dialog.getByRole("link", { name: "erosion" })).toBeVisible();
  await page.keyboard.press("Escape");

  // Each tag clicked narrows to photos that have it too.
  // With places too, tags and places are two tabs, Your tags first.
  await expect(page.getByRole("tab", { name: "Your tags" })).toHaveAttribute("aria-selected", "true");
  const tags = page.getByRole("tabpanel", { name: "Your tags" });
  await tags.getByRole("button", { name: "Wildlife · 2" }).click();
  await expect(page.getByText("2 photos have everything chosen.")).toBeVisible();
  await tags.getByRole("button", { name: "deer · 1" }).click();
  await expect(page.getByText("1 photo has everything chosen.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Gully after the storm/ })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("1 photo has everything chosen.")).toBeVisible();
  await page.getByRole("button", { name: "Show all" }).click();
  await expect(page.getByRole("button", { name: "Show all" })).toHaveCount(0);

  // Arranged by tag, a photo shows under each of its tags.
  await page.getByLabel("Arrange").selectOption({ label: "By tag" });
  await expect(page.getByRole("heading", { name: "Wildlife · 2" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Deer at the salt lick/ })).toHaveCount(2);

  // A photo point takes photos already in the plan, narrowed by tag.
  await page.getByLabel("New photo point").fill("Salt lick");
  await page.getByRole("button", { name: "Add photo point" }).click();
  await page.getByRole("button", { name: "Choose from your photos" }).click();
  await dialog.getByRole("tabpanel", { name: "Your tags" }).getByRole("button", { name: "deer · 1" }).click();
  await expect(dialog.getByRole("checkbox")).toHaveCount(1);
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Add 1 photo to this point" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Deer at the salt lick/ })).toBeVisible();
  await expect(page.getByText("No photos at this point yet")).toHaveCount(0);
});

test("several photos are tagged and placed at once, from the grid or the list", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Photos").click();
  await page.locator('input[type="file"]').setInputFiles([
    { name: "a.png", mimeType: "image/png", buffer: TINY_PNG },
    { name: "b.png", mimeType: "image/png", buffer: TINY_PNG },
    { name: "c.png", mimeType: "image/png", buffer: TINY_PNG },
  ]);
  await expect(page.getByText("3 photos added.")).toBeVisible();
  const dialog = page.getByRole("dialog");
  const bar = page.getByRole("region", { name: "Selected photos" });

  // Grid: Select puts a box on each photo; Shift ticks a run.
  await page.getByRole("button", { name: "Select", exact: true }).click();
  const boxes = page.getByRole("checkbox", { name: /^Select: / });
  await expect(boxes).toHaveCount(3);
  await boxes.nth(0).click();
  await boxes.nth(2).click({ modifiers: ["Shift"] });
  await expect(bar.getByText("3 photos selected")).toBeVisible();
  await bar.getByRole("button", { name: "Add tags" }).click();
  await dialog.getByLabel("Tags to add").fill("Wildlife");
  await dialog.getByLabel("Tags to add").press("Enter");
  await dialog.getByRole("button", { name: "Add to 3 photos" }).click();
  await expect(page.getByText("Added Wildlife to 3 photos.")).toBeVisible();

  // List: a row per photo, each with a box; taking a tag off one.
  await page.getByRole("group", { name: "View" }).getByRole("button", { name: "List" }).click();
  await expect(page).toHaveURL(/view=list/);
  await expect(bar.getByText("Tick photos to tag or place several at once.")).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(4);
  await boxes.nth(1).check();
  await bar.getByRole("button", { name: "Remove tags" }).click();
  await dialog.getByLabel("Wildlife").check();
  await dialog.getByRole("button", { name: "Remove from 1 photo" }).click();
  await expect(page.getByText("Took Wildlife off 1 photo.")).toBeVisible();

  // Placing: every photo shown, in a place, each keeping the rest.
  await bar.getByRole("button", { name: "Select all 3" }).click();
  await bar.getByRole("button", { name: "Place in…" }).click();
  await dialog.getByLabel("Property description").check();
  await dialog.getByRole("button", { name: "Place 3 photos" }).click();
  await expect(page.getByText("Put 3 photos in Property description.")).toBeVisible();
  await page.getByRole("tab", { name: "Places" }).click();
  await expect(page.getByRole("tabpanel", { name: "Places" }).getByRole("button", { name: "Property description · 3" })).toBeVisible();
  await expect(page.getByRole("tabpanel", { name: "Places" }).getByRole("button", { name: /Not placed yet/ })).toHaveCount(0);
});

test("a photo point shows two of its photos side by side, and remembers the pair", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await sidebarLink(page, "Photos").click();
  await expect(page.getByText("No photo points yet")).toBeVisible();

  await page.getByLabel("New photo point").fill("North gate");
  await page.getByRole("button", { name: "Add photo point" }).click();
  await expect(page.getByRole("heading", { name: "North gate" })).toBeVisible();
  await expect(page.getByText("No photos at this point yet")).toBeVisible();

  // Three photos at the point, dated from an old print to now.
  await page.locator('input[type="file"]').setInputFiles([
    { name: "a.png", mimeType: "image/png", buffer: TINY_PNG },
    { name: "b.png", mimeType: "image/png", buffer: TINY_PNG },
    { name: "c.png", mimeType: "image/png", buffer: TINY_PNG },
  ]);
  const dialog = page.getByRole("dialog");
  for (const [file, year] of [["a", "1952"], ["b", "1990"], ["c", "2026"]]) {
    // "^": the photo itself, not its Before or After button.
    await page.getByRole("button", { name: /^Photo, date not known/ }).first().click();
    await dialog.getByRole("button", { name: "Edit photo details" }).click();
    await dialog.getByLabel("Year").fill(year!);
    await dialog.getByLabel("Caption").fill(`From the gate, ${file}`);
    await dialog.getByRole("button", { name: "Save photo details" }).click();
    await expect(dialog.getByRole("heading", { name: year })).toBeVisible();
    await page.keyboard.press("Escape");
  }

  // The earliest and the latest, until another pair is chosen.
  await expect(page.getByRole("figure").nth(0)).toContainText("1952");
  await expect(page.getByRole("figure").nth(1)).toContainText("2026");
  await expect(page.getByText("About 38 years later")).toBeVisible();
  const marks = (caption: string) => page.getByRole("group", { name: `Before or after: From the gate, ${caption}` });
  await expect(marks("a").getByRole("button", { name: "Before" })).toHaveAttribute("aria-pressed", "true");
  await expect(marks("c").getByRole("button", { name: "After" })).toHaveAttribute("aria-pressed", "true");
  await marks("b").getByRole("button", { name: "Before" }).click();
  await expect(page.getByRole("figure").nth(0)).toContainText("1990");
  await expect(marks("a").getByRole("button", { name: "Before" })).toHaveAttribute("aria-pressed", "false");
  // Choosing the other side's photo swaps the two, and back.
  await marks("b").getByRole("button", { name: "After" }).click();
  await expect(page.getByRole("figure").nth(0)).toContainText("2026");
  await expect(page.getByRole("figure").nth(1)).toContainText("1990");
  await marks("b").getByRole("button", { name: "Before" }).click();
  await expect(page.getByRole("figure").nth(0)).toContainText("1990");

  await page.getByLabel("What marks the spot").fill("Capped rebar left of the gatepost");
  await page.getByRole("button", { name: "Save photo point" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("figure").nth(0)).toContainText("1990");
  await expect(page.getByLabel("What marks the spot")).toHaveValue("Capped rebar left of the gatepost");

  // The Photos page sums the point up; deleting the point keeps its photos.
  await sidebarLink(page, "Photos").click();
  await expect(page.getByRole("link", { name: /North gate.*3 photos, 1952–2026/ })).toBeVisible();
  await page.getByRole("link", { name: /North gate/ }).click();
  await page.getByRole("button", { name: "Delete photo point" }).click();
  await expect(page.getByText("Its 3 photos stay in your plan, under All photos.")).toBeVisible();
  await page.getByRole("button", { name: "Delete photo point" }).last().click();
  await expect(page.getByText("No photo points yet")).toBeVisible();
  await expect(page.getByRole("region", { name: "Not placed yet" }).getByRole("button")).toHaveCount(3);
});

test("a photo can sit in several sections at once, and leaving one keeps it in the plan", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();

  await sidebarLink(page, "Map and zones").click();
  await page.getByLabel("Add a zone").fill("Oak woodland");
  await page.getByRole("button", { name: "Add zone" }).click();
  await expect(page.getByRole("heading", { name: "Oak woodland", level: 1 })).toBeVisible();

  // An old print, added on the property description.
  await sidebarLink(page, "Property description").click();
  await expect(page.getByRole("heading", { name: "Property description" })).toBeVisible();
  await page.getByRole("region", { name: "Photos" }).locator('input[type="file"]').setInputFiles([
    { name: "old barn.png", mimeType: "image/png", buffer: TINY_PNG },
  ]);
  await expect(page.getByText("1 photo added.")).toBeVisible();

  // The same photo, put in the zone too from the photo itself — not copied. Sections have no other photo buttons.
  const photos = page.getByRole("region", { name: "Photos" });
  await expect(photos.getByRole("button", { name: /Choose from your photos|Take / })).toHaveCount(0);
  const dialog = page.getByRole("dialog");
  await photos.getByRole("button", { name: /^Photo, date not known/ }).click();
  await dialog.getByRole("button", { name: "Edit photo details" }).click();
  await dialog.getByLabel("Oak woodland (zone)").check();
  await dialog.getByRole("button", { name: "Save photo details" }).click();
  await expect(dialog.getByRole("button", { name: "Edit photo details" })).toBeVisible();
  await page.keyboard.press("Escape");

  await sidebarLink(page, "Photos").click();
  await expect(page.getByText("Property description · Oak woodland (zone)")).toBeVisible();
  await sidebarLink(page, "Map and zones").click();
  await page.getByRole("link", { name: "Oak woodland" }).click();
  await expect(page.getByRole("region", { name: "Photos" }).getByRole("button", { name: /^Photo, date not known/ })).toBeVisible();

  // Unticked from the description, it stays in the zone and the plan.
  await sidebarLink(page, "Property description").click();
  await photos.getByRole("button", { name: /^Photo, date not known/ }).click();
  await dialog.getByRole("button", { name: "Edit photo details" }).click();
  await dialog.getByLabel("Property description").uncheck();
  await dialog.getByRole("button", { name: "Save photo details" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("No photos here yet.")).toBeVisible();
  await sidebarLink(page, "Photos").click();
  await expect(page.getByText("Oak woodland (zone)", { exact: true })).toBeVisible();
});

test("photo points can be put in any order", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  for (const name of ["North gate", "Creek crossing"]) {
    await sidebarLink(page, "Photos").click();
    await page.getByLabel("New photo point").fill(name);
    await page.getByRole("button", { name: "Add photo point" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  await sidebarLink(page, "Photos").click();
  const names = page.getByRole("region", { name: "Photo points" }).getByRole("link");
  await expect(names).toHaveText([/North gate/, /Creek crossing/]);

  await page.getByRole("button", { name: "Move Creek crossing earlier" }).click();
  await expect(names).toHaveText([/Creek crossing/, /North gate/]);
  await page.reload();
  await expect(names).toHaveText([/Creek crossing/, /North gate/]);
});

test("photo points print a page each, and section photos print with their section unless left out", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose your plan folder" }).click();
  await page.getByLabel("Property name").fill("Oak Hollow");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("No photos yet — add a photo point")).toBeVisible();

  await sidebarLink(page, "Photos").click();
  await page.getByLabel("New photo point").fill("North gate");
  await page.getByRole("button", { name: "Add photo point" }).click();
  await expect(page.getByRole("heading", { name: "North gate" })).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles([
    { name: "then.png", mimeType: "image/png", buffer: TINY_PNG },
    { name: "now.png", mimeType: "image/png", buffer: TINY_PNG },
  ]);
  await expect(page.getByText("2 photos added.")).toBeVisible();

  await sidebarLink(page, "Property description").click();
  await expect(page.getByRole("heading", { name: "Property description" })).toBeVisible();
  await page.getByRole("region", { name: "Photos" }).locator('input[type="file"]').setInputFiles([
    { name: "old barn.png", mimeType: "image/png", buffer: TINY_PNG },
  ]);
  await expect(page.getByText("1 photo added.")).toBeVisible();

  await sidebarLink(page, "Overview").click();
  await expect(page.getByText(": 1 photo point · 3 photos")).toBeVisible();

  // From the Photos page: the photo points, one sheet each, before and after side by side.
  await sidebarLink(page, "Photos").click();
  await page.getByRole("link", { name: "Print photo points" }).click();
  const sheets = page.locator("section.plan-paper > h2");
  await expect(sheets).toHaveText(["Photo point: North gate"]);
  const point = page.locator("section.plan-paper", { hasText: "Photo point: North gate" });
  await expect(point.getByRole("heading", { name: "Before" })).toBeVisible();
  await expect(point.getByRole("heading", { name: "After" })).toBeVisible();
  await expect(point.getByRole("img")).toHaveCount(2);

  // The description's photo prints at its end, unless photos are left out.
  await page.getByRole("checkbox", { name: "Property description" }).click();
  await expect(sheets).toHaveText(["Property description", "Photo point: North gate"]);
  const description = page.locator("section.plan-paper", { hasText: "Background and history" });
  await expect(description.getByRole("heading", { name: "Photos" })).toBeVisible();
  await page.getByRole("checkbox", { name: "Photos at the end of each section" }).click();
  await expect(page).toHaveURL(/photos=none/);
  await expect(description.getByRole("heading", { name: "Photos" })).toHaveCount(0);
  await expect(point.getByRole("img")).toHaveCount(2);

  await page.emulateMedia({ media: "print" });
  await page.pdf({ path: test.info().outputPath("photo-points.pdf"), preferCSSPageSize: true });
});

/** The open plan's name, shown under the logo. */
function openPlanName(page: Page, name: string | RegExp) {
  return page.getByRole("navigation", { name: "Plan sections" }).getByText(name, { exact: typeof name === "string" });
}

async function openSettings(page: Page) {
  await sidebarLink(page, "Settings").click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
}

/** The backup section's own message; Updates has one too. */
function backupStatus(page: Page) {
  return page.getByRole("region", { name: "Back up and restore" }).getByRole("status");
}

async function saveSampleBackup(page: Page) {
  await page.goto("/?sample");
  await openSettings(page);
  await page.getByRole("button", { name: "Save a backup…" }).click();
  await expect(backupStatus(page)).toContainText("Saved and checked");
}

test("the menu can be put in your own order in Settings, and back", async ({ page }) => {
  await page.goto("/?sample");
  await openSettings(page);
  const nav = page.getByRole("navigation", { name: "Plan sections" });
  const groupTitles = nav.locator("button[aria-expanded]");
  await expect(groupTitles.nth(3)).toHaveText(/^Your plan/);

  // The arrows move a group, and a page within its group; the sidebar follows at once.
  await page.getByRole("button", { name: "Move Monitoring up" }).click();
  await expect(groupTitles.nth(3)).toHaveText(/^Monitoring/);
  const plan = page.getByRole("list", { name: "Pages in Your plan" });
  await plan.getByRole("button", { name: "Move Project record up" }).click();
  await expect(plan.getByRole("listitem")).toHaveText(["Goals", "Priority actions", "Project record", "Timeline"]);

  // Kept after a reload, until reset.
  await page.reload();
  await expect(groupTitles.nth(3)).toHaveText(/^Monitoring/);
  await page.getByRole("button", { name: "Reset to default menu order" }).click();
  await expect(groupTitles.nth(3)).toHaveText(/^Your plan/);
  await expect(page.getByRole("button", { name: "Reset to default menu order" })).toBeDisabled();
});

test("section progress can be turned off in Settings, and on again", async ({ page }) => {
  await page.goto("/?sample");
  const nav = page.getByRole("navigation", { name: "Plan sections" });
  await expect(nav.getByRole("link", { name: "Vision (done)" })).toBeVisible();
  await openSettings(page);
  await page.getByLabel("Show each section's progress").uncheck();
  await expect(nav.getByRole("link", { name: "Vision", exact: true })).toBeVisible();

  // Overview keeps its list of sections, without the circles or Continue.
  await page.reload();
  await sidebarLink(page, "Overview").click();
  await expect(page.getByRole("link", { name: /^Vision/ }).last()).toBeVisible();
  await expect(page.getByRole("link", { name: /\((done|started|not started)\)/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Continue:/ })).toHaveCount(0);

  await openSettings(page);
  await page.getByLabel("Show each section's progress").check();
  await expect(nav.getByRole("link", { name: "Vision (done)" })).toBeVisible();
});

test("a backup restores into a new folder and opens", async ({ page }) => {
  await saveSampleBackup(page);
  await expect(backupStatus(page)).toContainText("Madrone Hollow.zip");

  await page.getByRole("button", { name: "Restore from a backup…" }).click();
  const dialog = page.getByRole("dialog", { name: "Open this plan?" });
  await expect(dialog).toContainText("Madrone Hollow, 49 files");
  await expect(dialog).toContainText("you can come back to it any time");
  await dialog.getByRole("button", { name: "Open it now" }).click();

  await expect(page.getByRole("heading", { name: "Madrone Hollow" })).toBeVisible();
  await expect(openPlanName(page, /Madrone Hollow, restored/)).toBeVisible();
});

test("a restored plan can be left, and the original gone back to", async ({ page }) => {
  await saveSampleBackup(page);
  await page.getByRole("button", { name: "Restore from a backup…" }).click();
  await page.getByRole("dialog", { name: "Open this plan?" }).getByRole("button", { name: "Open it now" }).click();
  await expect(openPlanName(page, /Madrone Hollow, restored/)).toBeVisible();

  await openSettings(page);
  await page.getByRole("button", { name: "Open Madrone Hollow", exact: true }).click();
  await expect(openPlanName(page, "Madrone Hollow")).toBeVisible();

  await openSettings(page);
  await page.getByRole("button", { name: /^Open .*restored/ }).click();
  await expect(openPlanName(page, /Madrone Hollow, restored/)).toBeVisible();
});

test("staying after a restore keeps the plan open and adds the copy to the list", async ({ page }) => {
  await saveSampleBackup(page);
  await page.getByRole("button", { name: "Restore from a backup…" }).click();
  await page.getByRole("dialog", { name: "Open this plan?" }).getByRole("button", { name: "Stay in Madrone Hollow" }).click();

  await expect(page.getByText("is on your list of plans")).toBeVisible();
  await expect(openPlanName(page, "Madrone Hollow")).toBeVisible();
  await expect(page.getByRole("list", { name: "Your plans" }).getByRole("listitem")).toHaveCount(2);
});

test("the Welcome screen restores a backup, as on a new computer", async ({ page }) => {
  await saveSampleBackup(page);

  // Forget the plans, keeping the pretend disk with the backup on it.
  await page.evaluate(() => {
    const key = "groundwork:browser-shim-fs";
    const entries = JSON.parse(localStorage.getItem(key)!) as [string, unknown][];
    localStorage.setItem(key, JSON.stringify(entries.filter(([path]) => !path.endsWith("app-settings.json"))));
  });
  await page.goto("/");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Welcome to Groundwork" })).toBeVisible();

  await page.getByRole("button", { name: "Restore from a backup" }).click();
  await expect(page.getByRole("heading", { name: "Madrone Hollow" })).toBeVisible();
});

test("two plans are separate, and each can be switched to", async ({ page }) => {
  await page.goto("/?sample");
  await openSettings(page);
  await page.getByRole("button", { name: "Start a new plan…" }).click();
  await page.getByRole("dialog", { name: "Start a new plan" }).getByLabel("Property name").fill("Back forty");
  await page.getByRole("button", { name: "Choose a place…" }).click();

  // The name carries over, so it's only typed once.
  await expect(page.getByLabel("Property name")).toHaveValue("Back forty");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Back forty" })).toBeVisible();
  await expect(page.getByText("No vision yet")).toBeVisible();

  await openSettings(page);
  await page.getByRole("button", { name: "Open Madrone Hollow" }).click();
  await expect(page.getByRole("heading", { name: "Madrone Hollow" })).toBeVisible();
  await expect(page.getByText("No vision yet")).toHaveCount(0);

  await openSettings(page);
  await page.getByRole("button", { name: "Open Back forty" }).click();
  await expect(page.getByRole("heading", { name: "Back forty" })).toBeVisible();

  // Both plans are remembered after a reload.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Back forty" })).toBeVisible();
  await openSettings(page);
  await expect(page.getByRole("button", { name: "Open Madrone Hollow" })).toBeVisible();
});

test("a new plan can be abandoned for the one before it", async ({ page }) => {
  await page.goto("/?sample");
  await openSettings(page);
  await page.getByRole("button", { name: "Start a new plan…" }).click();
  await page.getByRole("dialog", { name: "Start a new plan" }).getByLabel("Property name").fill("Never mind");
  await page.getByRole("button", { name: "Choose a place…" }).click();

  await page.getByRole("button", { name: "Back to Madrone Hollow" }).click();
  await expect(page.getByRole("heading", { name: "Madrone Hollow" })).toBeVisible();
  await openSettings(page);
  await expect(page.getByRole("list", { name: "Your plans" }).getByRole("listitem")).toHaveCount(1);
});

test("removing a plan takes it off the list, and its folder can be opened again", async ({ page }) => {
  await saveSampleBackup(page);
  await page.getByRole("button", { name: "Restore from a backup…" }).click();
  await page.getByRole("dialog", { name: "Open this plan?" }).getByRole("button", { name: /^Stay in/ }).click();

  const list = page.getByRole("list", { name: "Your plans" });
  await page.getByRole("button", { name: /Remove .*restored.* from this list/ }).click();
  await expect(list.getByRole("listitem")).toHaveCount(1);

  await page.getByRole("button", { name: "Open a plan folder…" }).click();
  await expect(page.getByRole("heading", { name: "Madrone Hollow" })).toBeVisible();
  await openSettings(page);
  await expect(list.getByRole("listitem")).toHaveCount(2);
});

test("a plan whose folder has gone says so, and can't be switched to", async ({ page }) => {
  await saveSampleBackup(page);
  await page.getByRole("button", { name: "Restore from a backup…" }).click();
  await page.getByRole("dialog", { name: "Open this plan?" }).getByRole("button", { name: /^Stay in/ }).click();

  await page.evaluate(() => {
    const key = "groundwork:browser-shim-fs";
    const entries = JSON.parse(localStorage.getItem(key)!) as [string, unknown][];
    localStorage.setItem(key, JSON.stringify(entries.filter(([path]) => !path.startsWith("/browser-preview/restored/"))));
  });
  await page.reload();

  await expect(page.getByText("(can't be found)")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Open .*restored/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Find .*restored/ })).toBeVisible();
});

test("back up all my plans saves one zip each", async ({ page }) => {
  await saveSampleBackup(page);
  await expect(page.getByRole("button", { name: "Back up all my plans…" })).toHaveCount(0);
  await page.getByRole("button", { name: "Restore from a backup…" }).click();
  await page.getByRole("dialog", { name: "Open this plan?" }).getByRole("button", { name: /^Stay in/ }).click();

  await page.getByRole("button", { name: "Back up all my plans…" }).click();
  const saved = backupStatus(page);
  await expect(saved).toContainText("Saved and checked 2 backups");
  await expect(saved.getByRole("listitem")).toHaveCount(2);
  // Two plans with one name, and today's backup already there: nothing is overwritten.
  await expect(saved.getByRole("listitem").first()).toContainText(" 2.zip");
  await expect(saved.getByRole("listitem").last()).toContainText(" 3.zip");
});

test("a readable copy opens the print page with the worksheets included", async ({ page }) => {
  await page.goto("/?sample");
  await openSettings(page);
  await page.getByRole("link", { name: "Save a readable copy…" }).click();
  await expect(page.getByRole("heading", { name: "Print your plan" })).toBeVisible();
  await expect(page).toHaveURL(/worksheets=/);
});

test("the sidebar names the open plan, with no switcher", async ({ page }) => {
  await page.goto("/?sample");
  await expect(openPlanName(page, "Madrone Hollow")).toBeVisible();
  await expect(page.getByRole("button", { name: /Your plans/ })).toHaveCount(0);
});

test("the theme can be chosen, kept, and handed back to the computer", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/?sample");
  await openSettings(page);
  const html = page.locator("html");

  // Nothing chosen yet: it matches the computer, and follows it.
  await expect(page.getByRole("radio", { name: "Match this computer" })).toBeChecked();
  await expect(html).not.toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveClass(/dark/);

  // A choice stays put when the computer changes, and across a reload.
  await page.getByRole("radio", { name: "Light" }).check();
  await expect(html).not.toHaveClass(/dark/);
  await page.reload();
  await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();
  await expect(html).not.toHaveClass(/dark/);

  await page.getByRole("radio", { name: "Match this computer" }).check();
  await expect(html).toHaveClass(/dark/);
});

test("text size scales the screen but not the printout", async ({ page }) => {
  await page.goto("/?sample");
  await openSettings(page);
  const rootSize = () => page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  expect(await rootSize()).toBe("16px");

  await page.getByRole("radio", { name: "Larger" }).check();
  expect(await rootSize()).toBe("20px");
  await page.reload();
  await expect(page.getByRole("radio", { name: "Larger" })).toBeChecked();
  expect(await rootSize()).toBe("20px");

  await page.emulateMedia({ media: "print" });
  expect(await rootSize()).toBe("16px");
});

test("About shows the version, the license and the OSU notice", async ({ page }) => {
  await page.goto("/?sample");
  await openSettings(page);
  const about = page.getByRole("region", { name: "About Groundwork" });
  await expect(about).toContainText("Version");
  await expect(about).toContainText("MIT License");
  await expect(about).toContainText("© Oregon State University");
  await expect(about).toContainText("isn’t covered by the MIT License");
});

test("About links to the open-source licenses, which the preview doesn't have", async ({ page }) => {
  await page.goto("/?sample");
  await openSettings(page);
  await page.getByRole("link", { name: "Open-source licenses" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Open-source licenses" })).toBeVisible();
  // The list is written by the build (scripts/licenses.mjs); the dev server has none.
  await expect(page.getByText("This list is made when Groundwork is built")).toBeVisible();
});

test("the timeline lists the work by season, links to each action, and prints when asked", async ({ page }) => {
  await page.goto("/?sample");

  // Overview points to it.
  await page.getByRole("link", { name: /on your timeline/ }).click();
  await expect(page.getByRole("heading", { name: "Timeline", level: 1 })).toBeVisible();

  // The sample's lane clearing was due last summer.
  const late = page.getByRole("region", { name: "Running late" });
  await expect(late).toContainText("Clear the brush along the lane");
  await expect(late).toContainText("Was due Summer 2026");

  // Undated work and noted upkeep have their own places.
  await expect(page.getByRole("region", { name: "No dates yet" })).toContainText("Add gutters");
  await expect(page.getByRole("region", { name: "Upkeep to keep in mind" })).toContainText("Clear fir needles");

  // Done work isn't on it, and each row leads to its action.
  await expect(page.getByText("Test the well for bacteria")).toHaveCount(0);
  await page.getByRole("link", { name: /^Fence the creek/ }).click();
  await expect(page).toHaveURL(/#\/actions\//);

  // Printing it is a choice, off unless asked for.
  await sidebarLink(page, "Timeline").click();
  await page.getByRole("link", { name: "Print this section" }).click();
  await expect(page.getByRole("heading", { name: "Print your plan" })).toBeVisible();
  await expect(page.getByText("Upcoming work, season by season")).toBeVisible();
});

test("the timeline saves the plan's dates as a calendar file", async ({ page }) => {
  await page.goto("/?sample");
  await sidebarLink(page, "Timeline").click();
  await page.getByRole("button", { name: "Add to calendar…" }).click();

  const dialog = page.getByRole("dialog", { name: "Add to calendar" });
  await expect(dialog).toContainText(/\d+ things from your plan: .*repeating reminders/);
  await dialog.getByRole("button", { name: "Save calendar file…" }).click();
  await expect(dialog.getByRole("status")).toContainText("Saved Groundwork calendar Madrone Hollow.ics.");

  // The browser shim keeps the saved file; read it back.
  const text = await page.evaluate(() => {
    const entries = new Map(JSON.parse(localStorage.getItem("groundwork:browser-shim-fs") ?? "[]") as [string, { data?: number[] }][]);
    const file = entries.get("/browser-preview/calendar/Groundwork calendar Madrone Hollow.ics");
    return file?.data ? new TextDecoder().decode(new Uint8Array(file.data)) : "";
  });
  expect(text).toMatch(/^BEGIN:VCALENDAR\r\n/);
  expect(text).toContain("SUMMARY:Retake the photo at North gate\r\n");
  expect(text).toContain("UID:retake-point-north-gate-fall@sample-property.groundwork\r\n");
  expect(text).toContain("RRULE:FREQ=YEARLY\r\n");
  expect(text).toMatch(/DTSTART:\d{8}T090000\r\n/);
  // Done work isn't in it.
  expect(text).not.toContain("Test the well for bacteria");

  // A browser can't hand the file to Calendar; it says so.
  await dialog.getByRole("button", { name: "Open in Calendar" }).click();
  await expect(dialog.getByRole("alert")).toContainText("needs the desktop app");
});

test("a reminder shows on Overview, leads to its item, and can be marked done", async ({ page }) => {
  await page.goto("/?sample");

  // The sidebar says there are some, from any page.
  await expect(sidebarLink(page, "Overview")).toContainText(/\d+ reminders?/);

  // The lane clearing was due last summer and asks for a reminder, so it stays up until dealt with.
  const note = page.getByRole("region", { name: /^Reminders for/ });
  const lane = note.getByRole("listitem").filter({ hasText: "Clear the brush along the lane" });
  await expect(lane).toContainText("Planned to finish Summer 2026");

  // It leads to the action, where the choice is set.
  await lane.getByRole("link").click();
  await expect(page).toHaveURL(/#\/actions\/action-lane-brush/);
  await expect(page.getByRole("checkbox", { name: "Remind me when it’s due" })).toBeChecked();

  // The timeline marks it.
  await sidebarLink(page, "Timeline").click();
  await expect(page.getByRole("region", { name: "Running late" })).toContainText("(reminder on)");

  // Done for this season turns a one-off reminder off.
  await sidebarLink(page, "Overview").click();
  await lane.getByRole("button", { name: "Done for this season" }).click();
  await expect(lane).toHaveCount(0);
  await sidebarLink(page, "Timeline").click();
  await page.getByRole("link", { name: "Clear the brush along the lane" }).click();
  await expect(page.getByRole("checkbox", { name: "Remind me when it’s due" })).not.toBeChecked();
});

test("a zone's page gathers everything that names it, and goals list their actions", async ({ page }) => {
  await page.goto("/?sample");
  await sidebarLink(page, "Map and zones").click();
  await expect(page.getByRole("row", { name: /Home site and garden/ })).toContainText("3 actions · 1 photo point · 2 photos · 1 note · 1 attachment");
  await page.getByRole("link", { name: "Home site and garden" }).click();
  await expect(page.getByRole("heading", { name: "Home site and garden", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Print this section" })).toHaveCount(0);

  await expect(page.getByRole("region", { name: "Actions" })).toContainText("Test the well for bacteria");
  await expect(page.getByRole("region", { name: "Goals" })).toContainText("stand on its own against embers");
  await expect(page.getByRole("region", { name: "Field notes" })).toContainText("Last frost of the spring");
  await expect(page.getByRole("region", { name: "Attachments" })).toContainText("Well water test");

  // A photo point leads to the zones it looks over.
  await page.goto("/#/photos/point-north-gate");
  await page.getByRole("link", { name: "Oak woodland" }).click();
  await expect(page.getByRole("heading", { name: "Oak woodland", level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "Photo points" })).toContainText("North gate");

  await sidebarLink(page, "Goals").click();
  await page.getByRole("link", { name: /^Release the big oaks/ }).click();
  await expect(page).toHaveURL(/#\/actions\//);
});

test("help opens from the sidebar, and its contents bring a topic into view", async ({ page }) => {
  await page.goto("/?sample");
  await sidebarLink(page, "Help").click();
  await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
  await page
    .getByRole("navigation", { name: "Contents" })
    .getByRole("link", { name: "How your assessments shape your plan" })
    .click();
  await expect(page).toHaveURL(/#\/help#assessments$/);
  await expect(page.getByRole("heading", { level: 2, name: "How your assessments shape your plan" })).toBeInViewport();
  await page.getByRole("main").getByRole("link", { name: "Choose assessments" }).click();
  await expect(page).toHaveURL(/#\/assessments$/);

  // Learn more on a page goes straight to its topic.
  await sidebarLink(page, "Timeline").click();
  await page.getByRole("link", { name: "Learn more: Reminders and your calendar" }).click();
  await expect(page).toHaveURL(/#\/help#reminders$/);
  await expect(page.getByRole("heading", { level: 2, name: "Reminders and your calendar" })).toBeInViewport();
});

test("a timeline's photo leaves its point from the photo itself, and a zone sends you to the Photos page for new points", async ({ page }) => {
  await page.goto("/?sample#/photos/point-north-gate");
  const timeline = page.getByRole("region", { name: "Photos from this point" });
  await expect(timeline.getByText("Start", { exact: true })).toBeVisible();
  // Only Before and After under each photo: everything else is in the photo.
  await expect(timeline.getByRole("button", { name: /^(Replace|Take) / })).toHaveCount(0);
  // A point's page, alone, can also take photos already in the plan.
  await expect(page.getByRole("button", { name: "Choose from your photos" })).toHaveCount(1);

  // Taken off the point: the app fills the empty side, and the photo stays in the plan.
  await expect(page.getByRole("figure").nth(0)).toContainText("1952");
  await timeline.getByRole("button", { name: /^Cattle on the bench/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Edit photo details" }).click();
  await dialog.getByLabel("North gate (photo point)").uncheck();
  await dialog.getByRole("button", { name: "Save photo details" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(timeline.getByText("Cattle on the bench")).toHaveCount(0);
  await expect(page.getByRole("figure").nth(0)).toContainText("Summer 2019");
  await page.reload();
  await expect(page.getByRole("figure").nth(0)).toContainText("Summer 2019");
  await sidebarLink(page, "Photos").click();
  await expect(page.getByRole("button", { name: /Cattle on the bench/ })).toBeVisible();

  // The zone's page shows the point's timeline, and sends you to the Photos page to add another, with the zone ticked.
  await page.goto("/#/photos/point-north-gate");
  await page.getByRole("link", { name: "Irrigated pasture", exact: true }).click();
  const points = page.getByRole("region", { name: "Photo points" });
  await expect(points.getByText("Start", { exact: true })).toBeVisible();
  await points.getByRole("link", { name: "Add another on the Photos page" }).click();
  await expect(page.getByText("It will look over Irrigated pasture.")).toBeVisible();
  await expect(page.getByLabel("New photo point")).toBeFocused();
  await page.getByLabel("New photo point").fill("Pond outlet");
  await page.getByRole("button", { name: "Add photo point" }).click();
  await expect(page.getByRole("heading", { name: "Pond outlet" })).toBeVisible();
  await expect(page.getByText("Looks over Irrigated pasture")).toBeVisible();
});
