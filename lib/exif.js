// Turns the camera data Cloudinary reads from a photo (its "image_metadata")
// into the short form a post stores, e.g.
//   { camera: "Fujifilm X100V", lens: "23mm", aperture: "f/2", shutter: "1/250", iso: 400 }
// Returns null when the photo has none of it (screenshots, edited exports).

const text = (value) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";

// "28/10", "2.8" or "f/2.8" -> 2.8
const toNumber = (value) => {
  const s = text(String(value ?? "")).replace(/^f\//i, "");
  const fraction = s.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (fraction) return Number(fraction[2]) ? fraction[1] / fraction[2] : NaN;
  return s ? Number(s) : NaN;
};

const round = (n, places) => Number(n.toFixed(places));

function camera(make, model) {
  // Makers write themselves in many ways ("FUJIFILM", "NIKON CORPORATION")
  // The dot goes after the closing \b: "corp." at the very end of the text
  // has no word boundary after its dot, which used to leave it behind.
  const brand = make
    .replace(/\b(corporation|corp|co\.?,? ?ltd|imaging)\b\.?/gi, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s.,]+|[\s.,]+$/g, "");
  const nice = (s) =>
    s === s.toUpperCase() && s.length > 3
      ? s.charAt(0) + s.slice(1).toLowerCase()
      : s;
  if (!model) return nice(brand);
  // Many models already start with the brand: "Canon EOS R5"
  if (!brand || model.toLowerCase().startsWith(brand.toLowerCase().split(" ")[0])) {
    return model;
  }
  return `${nice(brand)} ${model}`;
}

function shutter(value) {
  const raw = text(String(value ?? ""));
  if (/^1\/\d+$/.test(raw)) return raw;
  const seconds = toNumber(raw);
  if (!(seconds > 0)) return "";
  if (seconds >= 1) return `${round(seconds, 1)}s`;
  return `1/${Math.round(1 / seconds)}`;
}

export default function parseExif(metadata) {
  if (!metadata || typeof metadata !== "object") return null;

  const make = text(metadata.Make);
  const model = text(metadata.Model);
  const lens = text(metadata.LensModel || metadata.Lens || metadata.LensInfo);
  const fNumber = toNumber(metadata.FNumber);
  const iso = Math.round(
    toNumber(metadata.ISO ?? metadata.ISOSpeedRatings ?? metadata.PhotographicSensitivity)
  );

  const exif = {
    camera: make || model ? camera(make, model) : "",
    lens,
    aperture: fNumber > 0 && fNumber < 100 ? `f/${round(fNumber, 1)}` : "",
    shutter: shutter(metadata.ExposureTime),
    iso: iso > 0 && iso < 10_000_000 ? iso : undefined,
  };

  const kept = Object.fromEntries(
    Object.entries(exif).filter(([, v]) => v !== "" && v !== undefined)
  );
  return Object.keys(kept).length ? kept : null;
}
