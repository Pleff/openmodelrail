import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PKG_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = path.resolve(PKG_DIR, "..", "..");
const PORTAL_SRC = path.join(REPO_ROOT, "portal", "src");
const BUILD_SRC = path.join(PKG_DIR, ".build-src");
const DIST_DIR = path.join(PKG_DIR, "dist");

const MODULES = [
  "svg.ts",
  "signal-svg.ts",
  "track-profile.ts",
  "vehicle-appearance.ts",
  "vehicle-set.ts",
  "track3d.ts",
  "vehicle3d.ts",
  "track-compatibility.ts",
];

function findTsc() {
  const candidates = [
    path.join(PKG_DIR, "node_modules", "typescript", "bin", "tsc"),
    path.join(REPO_ROOT, "tools", "build-site", "node_modules", "typescript", "bin", "tsc"),
    path.join(REPO_ROOT, "tools", "validate", "node_modules", "typescript", "bin", "tsc"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("TypeScript compiler (tsc) not found. Install devDependencies in packages/render or tools/build-site.");
}

function build() {
  fs.rmSync(BUILD_SRC, { recursive: true, force: true });
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(BUILD_SRC, { recursive: true });

  try {
    for (const file of MODULES) {
      const src = path.join(PORTAL_SRC, file);
      if (!fs.existsSync(src)) {
        throw new Error(`Missing source module: ${src}`);
      }
      fs.copyFileSync(src, path.join(BUILD_SRC, file));
    }
    fs.copyFileSync(path.join(PKG_DIR, "src", "index.ts"), path.join(BUILD_SRC, "index.ts"));

    const tsconfig = {
      compilerOptions: {
        target: "ES2023",
        module: "ESNext",
        moduleResolution: "Bundler",
        lib: ["ES2023", "DOM", "DOM.Iterable"],
        strict: true,
        declaration: true,
        declarationMap: true,
        rootDir: ".",
        outDir: "../dist",
        skipLibCheck: true,
        forceConsistentCasingInFileNames: true,
      },
      include: ["./**/*.ts"],
    };
    fs.writeFileSync(path.join(BUILD_SRC, "tsconfig.json"), JSON.stringify(tsconfig, null, 2) + "\n", "utf8");

    const tsc = findTsc();
    execFileSync(process.execPath, [tsc, "-p", path.join(BUILD_SRC, "tsconfig.json")], {
      stdio: "inherit",
    });

    console.log(`Built @openmodelrail/render: ${MODULES.length + 1} modules -> packages/render/dist/`);
  } finally {
    fs.rmSync(BUILD_SRC, { recursive: true, force: true });
  }
}

build();
