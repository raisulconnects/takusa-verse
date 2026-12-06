// Stand-in photos for the landing page, until there is a decision about
// showing community photos to logged-out visitors (docs/redesign-plan.md).
// All are Unsplash photos served by Picsum, under the Unsplash licence.

export type StandInPhoto = {
  id: number;
  author: string;
  alt: string;
};

// Picsum crops to any size, centred on the photo.
export const photoUrl = (id: number, width: number, height: number) =>
  `https://picsum.photos/id/${id}/${width}/${height}`;

export const PHOTOS = {
  storm: { id: 1019, author: "Patrick Fore", alt: "Storm clouds over a dark sea" },
  bridge: { id: 249, author: "Anders Jildén", alt: "A suspension bridge and city lights at night" },
  neon: { id: 274, author: "Wojtek Witkowski", alt: "Billboards lighting up a crowded square at night" },
  jellyfish: { id: 1069, author: "Marat Gilyadzinov", alt: "An orange jellyfish against deep blue water" },
  lioness: { id: 1074, author: "Samuel Scrimshaw", alt: "A lioness looking straight into the camera" },
  hooded: { id: 338, author: "Patryk Sobczak", alt: "A figure in a hood looking out over a grey sea" },
  hiker: { id: 177, author: "Danka & Peter", alt: "A hiker standing in a hazy mountain valley" },
  skyline: { id: 1067, author: "Kevin Young", alt: "A city skyline at sunrise" },
  alley: { id: 1047, author: "sergee bee", alt: "A narrow brick alley with fire escapes" },
  dog: { id: 237, author: "André Spieker", alt: "A black puppy looking up from a wooden floor" },
  cliffs: { id: 1018, author: "Andrew Ridley", alt: "A road winding below green cliffs under low cloud" },
  sunset: { id: 110, author: "Kenneth Thewissen", alt: "Trees silhouetted against an orange sunset" },
  waterfall: { id: 1035, author: "Jared Erondu", alt: "A person under a tall waterfall with a rainbow in the spray" },
  boat: { id: 211, author: "Martin Wessely", alt: "A weathered fishing boat moored in a harbour" },
  tower: { id: 1076, author: "Samuel Zeller", alt: "A dark building facade seen from below" },
  street: { id: 299, author: "Matthew Wiebe", alt: "A tall tower at the end of a city street" },
  scooters: { id: 342, author: "Steven Lewis", alt: "People on scooters in a busy street" },
  snow: { id: 1036, author: "Wolfgang Lutz", alt: "Tents in deep snow below mountain peaks" },
  canyon: { id: 1016, author: "Philippe Wuyts", alt: "Red rocks glowing in late light" },
  fjord: { id: 1015, author: "Alexey Topolyanskiy", alt: "A deep blue fjord between cliffs" },
  camera: { id: 250, author: "Nicola Perantoni", alt: "An old rangefinder camera resting on piano keys" },
  bench: { id: 129, author: "Charlie Foster", alt: "Two people on a bench looking out at hazy water" },
  forest: { id: 1043, author: "Christian Joudrey", alt: "Granite cliffs above a forest and a still river" },
} satisfies Record<string, StandInPhoto>;

// Order matters: neighbours in the corridor should contrast in tone.
// Exactly as many as the hero has cards per rail, so every one is shown
export const HERO_PHOTOS: StandInPhoto[] = [
  PHOTOS.bridge, PHOTOS.lioness, PHOTOS.storm, PHOTOS.neon, PHOTOS.hiker,
  PHOTOS.jellyfish, PHOTOS.alley, PHOTOS.sunset, PHOTOS.hooded, PHOTOS.skyline,
];

// One "roll" from a city walk, shown as a contact sheet
export const CONTACT_SHEET: { photo: StandInPhoto; frame: string; pick?: boolean }[] = [
  { photo: PHOTOS.street, frame: "12" },
  { photo: PHOTOS.alley, frame: "12A", pick: true },
  { photo: PHOTOS.scooters, frame: "13" },
  { photo: PHOTOS.tower, frame: "13A" },
  { photo: PHOTOS.neon, frame: "14" },
  { photo: PHOTOS.skyline, frame: "14A" },
  { photo: PHOTOS.boat, frame: "15" },
  { photo: PHOTOS.bridge, frame: "15A", pick: true },
  { photo: PHOTOS.hooded, frame: "16" },
  { photo: PHOTOS.storm, frame: "16A" },
  { photo: PHOTOS.bench, frame: "17" },
  { photo: PHOTOS.dog, frame: "17A" },
];

// A five-frame series from one trip, for the fan
export const SERIES: StandInPhoto[] = [
  PHOTOS.hiker, PHOTOS.cliffs, PHOTOS.snow, PHOTOS.canyon, PHOTOS.fjord,
];

export const ALL_CREDITS = [
  ...new Set(
    [...HERO_PHOTOS, ...CONTACT_SHEET.map((f) => f.photo), ...SERIES, PHOTOS.camera].map(
      (p) => p.author,
    ),
  ),
];
