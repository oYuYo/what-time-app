import { Temporal } from 'temporal-polyfill'

/**
 * 画面に表示する、ある時点・あるタイムゾーンでの日時とUTCオフセット
 */
export interface ZonedTime {
  now: string //"YYYY-MM-DDTHH:MM"
  utc: string //"(UTC+09:00)"
}

/**
 * ブラウザが対応している IANA タイムゾーン ID の一覧を返す（先頭に UTC を加える）
 * Intl.supportedValuesOf 非対応の環境では、端末のタイムゾーンと UTC のみを返す
 */
export const getTimeZoneIds = (): string[] => {
  //Intl.supportedValuesOf は ES2022 の API で、tsconfig の lib（ES2020）には型がないため Reflect で取得する
  const supportedValuesOf: unknown = Reflect.get(Intl, 'supportedValuesOf')
  const ids: string[] =
    typeof supportedValuesOf === 'function'
      ? supportedValuesOf.call(Intl, 'timeZone')
      : [Temporal.Now.timeZoneId()]
  return ['UTC', ...ids.filter((id) => id !== 'UTC')]
}

/**
 * タイムゾーンの表示名（例: "Japan Standard Time"）を返す。取得できない場合は ID を返す
 */
export const getTimeZoneName = (id: string, locale = 'en'): string => {
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone: id,
    timeZoneName: 'longGeneric'
  }).formatToParts(0)
  return parts.find((p) => p.type === 'timeZoneName')?.value ?? id
}

const toZonedTime = (zdt: Temporal.ZonedDateTime): ZonedTime => {
  return {
    now: zdt.toPlainDateTime().toString({ smallestUnit: 'minute' }),
    utc: `(UTC${zdt.offset})`
  }
}

/**
 * 指定した瞬間（既定は現在時刻）の、指定タイムゾーンでの日時とオフセットを返す
 */
export const getZonedTime = (
  timeZoneId: string,
  instant: Temporal.Instant = Temporal.Now.instant()
): ZonedTime => {
  return toZonedTime(instant.toZonedDateTimeISO(timeZoneId))
}

/**
 * fromTimeZoneId での日時（"YYYY-MM-DDTHH:MM"）を、toTimeZoneId での日時とオフセットに変換する
 * サマータイムは指定日時の時点のものが反映される
 */
export const convertDateTime = (
  dateTime: string,
  fromTimeZoneId: string,
  toTimeZoneId: string
): ZonedTime => {
  const zdt = Temporal.PlainDateTime.from(dateTime).toZonedDateTime(fromTimeZoneId)
  return toZonedTime(zdt.withTimeZone(toTimeZoneId))
}
