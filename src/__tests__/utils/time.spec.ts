import { describe, test, expect } from 'vitest'
import { Temporal } from 'temporal-polyfill'
import { convertDateTime, getTimeZoneIds, getTimeZoneName, getZonedTime } from '@/utils/time'

const at = (iso: string) => Temporal.Instant.from(iso)

describe('utils/time.tsのテスト', () => {
  test('getTimeZoneIds(): IANA タイムゾーン ID の一覧を返し、先頭は UTC である', () => {
    const ids = getTimeZoneIds()
    expect(ids[0]).toBe('UTC')
    expect(ids).toContain('Asia/Tokyo')
    expect(ids).toContain('Europe/London')
    expect(ids).toContain('America/New_York')
    expect(new Set(ids).size).toBe(ids.length) //重複がない
  })

  test('getTimeZoneName(): 表示名を返す', () => {
    expect(getTimeZoneName('Asia/Tokyo')).toBe('Japan Standard Time')
    expect(getTimeZoneName('America/New_York')).toBe('Eastern Time')
  })

  test('getZonedTime(): サマータイムのない地域', () => {
    const instant = at('2023-11-09T13:53:27Z')
    expect(getZonedTime('Asia/Tokyo', instant)).toEqual({
      now: '2023-11-09T22:53',
      utc: '(UTC+09:00)'
    })
    expect(getZonedTime('UTC', instant)).toEqual({ now: '2023-11-09T13:53', utc: '(UTC+00:00)' })
    expect(getZonedTime('Asia/Kathmandu', instant)).toEqual({
      now: '2023-11-09T19:38',
      utc: '(UTC+05:45)'
    })
    expect(getZonedTime('Pacific/Pago_Pago', instant)).toEqual({
      now: '2023-11-09T02:53',
      utc: '(UTC-11:00)'
    })
  })

  test('getZonedTime(): サマータイムの開始前後（Europe/London, 2024-03-31 01:00Z）', () => {
    expect(getZonedTime('Europe/London', at('2024-03-31T00:30Z'))).toEqual({
      now: '2024-03-31T00:30',
      utc: '(UTC+00:00)'
    })
    expect(getZonedTime('Europe/London', at('2024-03-31T01:30Z'))).toEqual({
      now: '2024-03-31T02:30',
      utc: '(UTC+01:00)'
    })
  })

  test('getZonedTime(): サマータイムの終了前後（America/New_York, 2024-11-03 06:00Z）', () => {
    expect(getZonedTime('America/New_York', at('2024-11-03T05:30Z'))).toEqual({
      now: '2024-11-03T01:30',
      utc: '(UTC-04:00)'
    })
    expect(getZonedTime('America/New_York', at('2024-11-03T06:30Z'))).toEqual({
      now: '2024-11-03T01:30',
      utc: '(UTC-05:00)'
    })
  })

  test('convertDateTime(): 同じタイムゾーン同士では日時が変わらない', () => {
    expect(convertDateTime('2023-11-09T22:53', 'Asia/Tokyo', 'Asia/Tokyo')).toEqual({
      now: '2023-11-09T22:53',
      utc: '(UTC+09:00)'
    })
  })

  test('convertDateTime(): 指定日時の時点のサマータイムが反映される', () => {
    //冬: London は UTC+0
    expect(convertDateTime('2024-01-15T09:00', 'Asia/Tokyo', 'Europe/London')).toEqual({
      now: '2024-01-15T00:00',
      utc: '(UTC+00:00)'
    })
    //夏: London は UTC+1
    expect(convertDateTime('2024-07-15T09:00', 'Asia/Tokyo', 'Europe/London')).toEqual({
      now: '2024-07-15T01:00',
      utc: '(UTC+01:00)'
    })
    //変換元がサマータイム中
    expect(convertDateTime('2024-07-15T12:00', 'America/New_York', 'Asia/Tokyo')).toEqual({
      now: '2024-07-16T01:00',
      utc: '(UTC+09:00)'
    })
    //分単位のオフセット
    expect(convertDateTime('2023-11-09T00:10', 'Asia/Kathmandu', 'UTC')).toEqual({
      now: '2023-11-08T18:25',
      utc: '(UTC+00:00)'
    })
  })
})
