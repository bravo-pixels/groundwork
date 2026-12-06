import { useUiStore, type TextSize, type ThemePreference } from "@/stores/ui";
import { ChoiceGroup } from "./ChoiceGroup";

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Match this computer" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const TEXT_SIZES: { value: TextSize; label: string }[] = [
  { value: "standard", label: "Standard" },
  { value: "large", label: "Large" },
  { value: "larger", label: "Larger" },
];

/** Theme and text size, for this computer (docs/settings.md). */
export function AppearanceSection() {
  const themePreference = useUiStore((state) => state.themePreference);
  const textSize = useUiStore((state) => state.textSize);
  const setThemePreference = useUiStore((state) => state.setThemePreference);
  const setTextSize = useUiStore((state) => state.setTextSize);

  return (
    <section aria-labelledby="appearance-heading" className="flex flex-col gap-4">
      <h2 id="appearance-heading" className="heading-2">
        Appearance
      </h2>
      <ChoiceGroup legend="Theme" name="theme" value={themePreference} choices={THEMES} onChange={setThemePreference} />
      <ChoiceGroup legend="Text size" name="text-size" value={textSize} choices={TEXT_SIZES} onChange={setTextSize} />
    </section>
  );
}
