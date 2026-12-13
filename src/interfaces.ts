export interface Timezone {
  id: string //IANA time zone ID (例: Asia/Tokyo)
  name: string //表示名 (例: Japan Standard Time)
  utc: string //UTCからのオフセット (例: (UTC+09:00))。サマータイムにより変わる
  now: string //表示する日時 (YYYY-MM-DDTHH:MM)
}
