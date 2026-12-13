import { Temporal } from 'temporal-polyfill'

/**
 * 時差（時間単位、例: 5.75）を Temporal のオフセット形式のタイムゾーン ID（例: "+05:45"）に変換する
 */
export const offsetToTimeZone = (offset: number): string => {
  const sign = offset < 0 ? '-' : '+'
  const totalMinutes = Math.round(Math.abs(offset) * 60)
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0')
  const mm = String(totalMinutes % 60).padStart(2, '0')
  return `${sign}${hh}:${mm}`
}

/**
 * 日時を画面表示用の文字列（"YYYY-MM-DDTHH:MM"）にする
 */
const toMinuteString = (zdt: Temporal.ZonedDateTime): string => {
  return zdt.toPlainDateTime().toString({ smallestUnit: 'minute' })
}

/**
 * 指定した瞬間（既定は現在時刻）の、指定オフセットでの日時を返す
 */
export const formatTimeAtOffset = (
  offset: number,
  instant: Temporal.Instant = Temporal.Now.instant()
): string => {
  return toMinuteString(instant.toZonedDateTimeISO(offsetToTimeZone(offset)))
}

/**
 * fromOffset での日時（"YYYY-MM-DDTHH:MM"）を、toOffset での日時に変換する
 */
export const convertDateTime = (dateTime: string, fromOffset: number, toOffset: number): string => {
  const zdt = Temporal.PlainDateTime.from(dateTime).toZonedDateTime(offsetToTimeZone(fromOffset))
  return toMinuteString(zdt.withTimeZone(offsetToTimeZone(toOffset)))
}
