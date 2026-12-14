/** Serializable state for a single countdown timer card. Persisted via AsyncStorage. */
export interface TargetBlockType {
  id: number;
  targetHour: number;
  targetMinute: number;
  deductMinute: number;
  deductSecond: number;
  targetZone: "zone1" | "zone2";
  countdown: string;
  name: string;
  alertMinutesBefore: number | null;
  alertFired: boolean;
  notificationId?: string | null;
  /** Number of times the current alert has been snoozed (reset to 0 on dismiss). */
  snoozeCount?: number;
  /** When the cue's time, zone or buffer was last set (ms). Fire times before this do not count as passed. Old cues have none. */
  timeSetAtMs?: number;
}
