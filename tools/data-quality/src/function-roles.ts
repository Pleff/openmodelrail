import fs from "node:fs";

const root = new URL("../../../", import.meta.url);
const groups: Record<string, string[]> = JSON.parse(fs.readFileSync(
  new URL("tools/export-railplanner/function-roles.json", root), "utf8"));
const schema = JSON.parse(fs.readFileSync(new URL("spec/v0.1/vehicle-catalog.schema.json", root), "utf8"));
const allowed = new Set<string>(schema.$defs.functionRole.enum);
const roles = new Map<string, string>();
function normalize(label: string) {
  return label.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
}

for (const [role, labels] of Object.entries(groups)) {
  if (!allowed.has(role)) throw new Error("Unknown function role " + role);
  for (const label of labels) {
    const key = normalize(label);
    if (!key || roles.has(key)) throw new Error("Empty or duplicate function label: " + label);
    roles.set(key, role);
  }
}

export function inferFunctionRole(label: string): string {
  return roles.get(normalize(label)) ?? "OTHER";
}

// Manufacturer manuals, page 5. These short labels alone do not prove a sound effect.
const manualRoles = new Map([
  ["h0-maerklin:36435/F10/Lüfter", "FAN_SOUND"],
  ["h0-maerklin:36438/F11/Lüfter", "FAN_SOUND"],
  ["h0-maerklin:39829/F13/Lüfter", "FAN_SOUND"],
  ["h0-maerklin:39829/F14/Ankuppeln / Abkuppeln", "COUPLING_SOUND"],
  ["h0-maerklin:39870/F13/Lüfter", "FAN_SOUND"],
]);

// Only replace known legacy misclassifications. Keep more specific manual assignments.
const replacements = new Map([
  ["INTERIOR_LIGHT", ["ENGINE_ROOM_LIGHT"]],
  ["WHISTLE", ["CONDUCTOR_WHISTLE"]],
  ["SMOKE", ["STEAM_RELEASE", "PRESSURE_RELEASE"]],
  ["COUPLER", ["COUPLING_SOUND", "UNCOUPLING_SOUND"]],
  ["CAB_LIGHT", ["CAB_DOOR"]],
  ["STATION_ANNOUNCEMENT", ["TRAIN_ANNOUNCEMENT", "WARNING_ANNOUNCEMENT"]],
  ["BRAKE_SQUEAL", ["HANDBRAKE"]],
  ["PANTOGRAPH", ["PANTOGRAPH_SOUND"]],
]);

export function reviewedRole(article: string, fn: { key: number; label: string; role?: string }): string {
  const role = manualRoles.get(article + "/F" + fn.key + "/" + fn.label) ?? inferFunctionRole(fn.label);
  if (!fn.role || fn.role === "OTHER" || replacements.get(fn.role)?.includes(role)) return role;
  return fn.role;
}
