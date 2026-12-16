// Classic mode: the sales and charts data contract.
// The engine (strategy/classic-sales.js constants, strategy/classic-market.js simulation) writes these shapes into
// the save. Visuals read them from the game state; see docs/classic-sales.md for what each number means.

export type Platform = 'spotify' | 'aMusic' | 'youtube';
export type RadioFormat = 'pop' | 'rhythmic' | 'rnbHipHop' | 'country' | 'latin' | 'adultContemporary';
export type Day = 'Fri' | 'Sat' | 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu';
export type ChartName = 'hot100' | 'billboard200' | 'videos';
export type Trend = 'up' | 'down' | 'flat';
export type CertLevel = 'Gold' | 'Platinum' | 'Diamond';

/** Friday-to-Thursday tracking week. Dates are YYYY-MM-DD. The chart is revealed on chartDate (the Tuesday after). */
export interface TrackingWeek { start: string; end: string; chartDate: string; days: { day: Day; date: string }[] }

/** On-demand streams in one week. premium + free = total. A Music is all premium; YouTube plays are free (video). */
export interface StreamSplit {
  spotify: { premium: number; free: number };
  aMusic: number;
  youtube: number;
  premium: number;
  free: number;
  total: number;
}

export interface RadioFormatWeek { audience: number; spins: number; stations: number }
export interface RadioWeek {
  /** Weekly impressions: spins × listeners, summed over formats. */
  audience: number;
  spins: number;
  /** Stations that added the song this week. */
  adds: number;
  byFormat: Partial<Record<RadioFormat, RadioFormatWeek>>;
}

/** One day of a tracking week. */
export interface DayStat { day: Day; date: string; streams: number; downloads: number; pure: number; units: number; points: number }

/** Shared by every weekly row. `week` is the game week number; `weekOut` is 1 for release week. */
interface WeekBase {
  week: number;
  weekOut: number;
  tracking: TrackingWeek;
  /** Chart position that week, or null when off the chart. */
  position: number | null;
  days: DayStat[];
}

export interface SongWeek extends WeekBase {
  streams: StreamSplit;
  downloads: number;
  radio: RadioWeek;
  /** Hot 100 points: premium streams + free/video streams × 0.5 + radio × 0.35 + downloads × 150. */
  points: number;
  /** Streams this week that came from the song's own buzz (word of mouth, viral moments). */
  buzzStreams: number;
  /** Music video views that week (already included in streams.youtube). */
  videoViews: number;
}

export interface AlbumWeek extends WeekBase {
  /** Billboard 200 units = pure + trackUnits + streamUnits. */
  units: number;
  pure: number;
  physical: number;
  digital: number;
  trackUnits: number;
  streamUnits: number;
  /** Streams and track downloads of the album's songs that week (from their SongWeek rows). */
  streams: StreamSplit;
  trackDownloads: number;
  /** Physical copies by variant that week, e.g. { Standard: 1200, Signed: 300 }. */
  variants: Record<string, number>;
}

export interface VideoWeek extends WeekBase { views: number }

export interface TourShow {
  id: string;
  venue: string;
  city: string;
  region: string;
  type: 'club' | 'theater' | 'hall' | 'arena' | 'stadium';
  capacity: number;
  price: number;
  /** Game week the show is played. */
  week: number;
  status: 'on sale' | 'sold out' | 'played';
  sold: number;
  gross: number;
  /** Cumulative tickets sold at the end of each week since on-sale: the seat map fills from this. */
  history: { week: number; sold: number }[];
}
export interface TourWeek extends WeekBase { ticketsSold: number; gross: number; showsPlayed: number; merch: number }

export interface ChartRun {
  name: ChartName | null;
  position: number | null;
  peak: number | null;
  weeksOn: number;
  weeksAtPeak: number;
  /** One entry per tracking week since release; position is null when off the chart. */
  history: { week: number; position: number | null }[];
  /** Songs only: position 1 to 25 on Bubbling Under Hot 100 this week (null when on the Hot 100 or below #125). */
  bubbling?: number | null;
  bubblingPeak?: number | null;
}

export interface Certification { level: CertLevel; times: number; units: number }

/** Midweek projection for release week, worked out on release day. `final` is filled once the week closes. */
export interface FirstWeek {
  metric: 'points' | 'units' | 'views';
  projected: { low: number; high: number };
  /** Cumulative projection by day. */
  days: { day: Day; date: string; low: number; high: number }[];
  final: number | null;
  /** Album only: the projected split. */
  split?: { pure: number; streamUnits: number; trackUnits: number };
}

export interface BuzzTrigger { week: number; kind: 'tiktok' | 'celebrity' | 'tv' | 'meme' | 'playlist' | 'festival' | 'radio' | 'video'; text: string; streams: number }

interface SalesBase<K extends string, W> {
  version: 1;
  kind: K;
  /** Player releases keep every week; AI releases keep only the latest row, without days and tracking. */
  weeks: W[];
  chart: ChartRun;
  certification: Certification | null;
  firstWeek: FirstWeek | null;
}

export interface SongSales extends SalesBase<'song', SongWeek> {
  totals: { streams: StreamSplit; downloads: number; radioAudience: number; points: number; certUnits: number };
  buzz: { value: number; trend: Trend; trending: boolean; triggers: BuzzTrigger[] };
  radio: {
    formats: RadioFormat[];
    impactWeek: number | null;
    status: 'not serviced' | 'impacting' | 'climbing' | 'peaked' | 'recurrent';
    peakAudience: number;
    peakWeek: number | null;
    stations: number;
  };
}
export interface AlbumSales extends SalesBase<'album', AlbumWeek> {
  totals: { units: number; pure: number; physical: number; digital: number; trackUnits: number; streamUnits: number; certUnits: number };
  variants: { name: string; price: number }[];
}
export interface VideoSales extends SalesBase<'video', VideoWeek> {
  totals: { views: number };
  views24h: number;
  trendingPeak: number | null;
}
export interface TourSales extends SalesBase<'tour', TourWeek> {
  shows: TourShow[];
  totals: { tickets: number; capacity: number; gross: number; shows: number; played: number; selloutPct: number; avgPrice: number; merch: number };
}
export type PackageSales = SongSales | AlbumSales | VideoSales | TourSales;

/** A plaque, appended once when a release reaches a new level (fire the ceremony once per entry). */
export interface CertificationEvent {
  id: string;
  packageId: string;
  name: string;
  kind: 'song' | 'album';
  level: CertLevel;
  times: number;
  units: number;
  week: number;
  date: string;
}

export interface PlayerWeek {
  week: number;
  tracking: TrackingWeek;
  streams: StreamSplit;
  downloads: number;
  radioAudience: number;
  pure: number;
  /** Streaming, sales and radio-free income paid to you that week, after royalties and the label. */
  income: number;
  momentum: number;
  fameFloor: number;
}

export interface PlayerSales {
  version: 1;
  trackingWeek: TrackingWeek | null;
  /** People who check out anything you put out. Grows with Renown and almost never falls. */
  fameFloor: number;
  /** fameFloor × momentum: who is paying attention right now. Replaces the old Reach. */
  audience: number;
  /** Fans who buy physical copies, buy first-week and sell out shows. */
  coreFans: number;
  momentum: { value: number; label: string; icon: string; trend: Trend; history: { week: number; value: number }[] };
  listeners: {
    /** Unique listeners across the last four weeks of streams. */
    monthly: number;
    byPlatform: Record<Platform, number>;
    byCity: { city: string; country: string; listeners: number }[];
    history: { week: number; monthly: number }[];
  };
  certifications: CertificationEvent[];
  /** Newest last, capped at 104 weeks. */
  weekly: PlayerWeek[];
  /** Why momentum and Renown moved last week, as short lines for the report. */
  why: string[];
}

/** The festival invitation fields the engine adds. */
export interface FestivalResult {
  billing: 'opening' | 'side-stage' | 'main-stage' | 'headliner';
  fee: number;
  crowd: number;
  viralMoment: string | null;
  /** Extra streams across the setlist the week after. */
  streamBump: number;
}
