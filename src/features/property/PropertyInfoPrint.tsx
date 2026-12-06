import { PrintField } from "@/features/export/PrintField";
import { PrintHeading } from "@/features/export/PrintHeading";
import { WritingLines } from "@/features/export/WritingLines";
import type { Property } from "@/lib/schema/property";
import type { Zones } from "@/lib/schema/zones";
import { ACREAGE_LINES, acreageFromZones } from "@/lib/acreageLines";

function acres(value: number | null) {
  return value === null ? "" : value.toLocaleString();
}

/** Template p. 2, property information, with the acreage broken down as the template lists it. */
export function PropertyInfoPrint({ property, zones }: { property: Property; zones: Zones }) {
  const lines = property.acreageFromZones
    ? acreageFromZones(zones.zones)
    : ACREAGE_LINES.map((line) => ({ ...line, acres: property.acreageBreakdown[line.key] }));
  return (
    <>
      <dl className="space-y-3">
        <PrintField label="Property name">{property.name}</PrintField>
        <PrintField label="Property address">{property.address}</PrintField>
        <PrintField label="Legal description">{property.legalDescription}</PrintField>
        <PrintField label="Location">{property.location}</PrintField>
        <PrintField label="County">{property.county}</PrintField>
        <PrintField label="Zoning">{property.zoning}</PrintField>
        <PrintField label="Special assessment">{property.specialAssessments}</PrintField>
        <PrintField label="Fire protection district">{property.fireProtectionDistrict}</PrintField>
      </dl>

      <div className="break-inside-avoid">
        <PrintHeading>Acreage</PrintHeading>
        <table className="mt-2 w-full border-collapse text-sm">
          <tbody>
            {lines.map((line) => (
              <tr key={line.key} className="border-b border-foreground/20">
                <th scope="row" className="py-1.5 pr-4 text-left font-sans font-normal">
                  {line.label}
                </th>
                <td className="w-32 py-1.5 text-right font-serif tabular-nums">
                  {acres(line.acres) || <WritingLines />}
                </td>
              </tr>
            ))}
            <tr className="border-b border-foreground/60">
              <th scope="row" className="py-1.5 pr-4 text-left font-sans font-semibold">
                Total acreage
              </th>
              <td className="w-32 py-1.5 text-right font-serif font-semibold tabular-nums">
                {acres(property.acreage) || <WritingLines />}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {property.notes && (
        <dl>
          <PrintField label="Notes">{property.notes}</PrintField>
        </dl>
      )}
    </>
  );
}
