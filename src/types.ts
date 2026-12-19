export interface Profile {
  display_name: string | null;
  birth_year: number | null;
  max_hr: number | null;
  resting_hr: number | null;
  threshold_pace_s_per_km: number | null;
  default_days_per_week: number | null;
}

export interface Activity {
  id: string;
  source: string;
  sport: string;
  started_at: string;
  duration_s: number;
  distance_m: number;
  elevation_gain_m: number | null;
  avg_hr: number | null;
  max_hr: number | null;
  pace_s_per_km: number | null;
}

export interface NewActivity {
  started_at: string;
  duration_s: number;
  distance_m: number;
  avg_hr?: number | null;
}

export interface WeeklyPoint {
  week_start: string;
  distance_km: number;
  duration_h: number;
  sessions: number;
  elevation_m: number;
  load: number;
}

export interface WeeklyAnalytics {
  weeks: WeeklyPoint[];
  volume_trend_km_per_week: number | null;
}

export interface LoadPoint {
  day: string;
  atl: number;
  ctl: number;
  tsb: number;
  acwr: number | null;
}

export type Severity = 'info' | 'warning' | 'critical';

export interface Recommendation {
  id: string;
  created_at: string;
  rule_id: string;
  severity: Severity;
  message: string;
}

export type SessionStatus = 'planned' | 'done' | 'skipped';

export interface PlannedSession {
  id: string;
  date: string;
  kind: string;
  title: string;
  description: string;
  target_distance_m: number;
  target_duration_s: number;
  status: SessionStatus;
}

export interface Plan {
  id: string;
  status: string;
  start_date: string;
  end_date: string;
  version: number;
}

export interface PlanDetail extends Plan {
  sessions: PlannedSession[];
}

export interface Adaptation {
  id: string;
  reason: string;
}

export interface GeneratePlanBody {
  goal: { name: string; race_date: string; distance_m: number };
  days_per_week?: number;
  current_weekly_km?: number | null;
}

export interface CorosStatus {
  connected: boolean;
  mcp_url: string;
  last_synced_at: string | null;
}

export interface ImportResult {
  created: number;
  updated: number;
}
