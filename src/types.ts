export interface Movie {
  id: string;
  title: string;
  venue: string;
  screen: string;
  date: string; // "2026-03-13", "2026-03-14", "2026-03-15"
  time: string; // "10:20 AM"
  duration: string; // "86 min"
  language: string;
  genre: string;
  notes?: string;
  selected?: boolean;
  specialEvent?: string;
}

export const VENUES = [
  "Inox Maison, BKC",
  "PVR Icon, Andheri W",
  "PVR Citi Mall, Andheri W",
  "Cinépolis, Andheri W",
  "PVR Dynamix Mall, Juhu"
];

export const DATES = [
  { label: "Friday, 13 March", value: "2026-03-13" },
  { label: "Saturday, 14 March", value: "2026-03-14" },
  { label: "Sunday, 15 March", value: "2026-03-15" }
];
