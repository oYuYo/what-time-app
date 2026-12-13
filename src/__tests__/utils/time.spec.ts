import { describe, test, expect } from 'vitest'
import { Temporal } from 'temporal-polyfill'
import timezoneJson from '@/assets/timezone.json'
import { convertDateTime, formatTimeAtOffset, offsetToTimeZone } from '@/utils/time'

const offsets = [...new Set(timezoneJson.timezones.timezone.map((tz) => tz.offset))]

describe('utils/time.tsのテスト', () => {
  test('offsetToTimeZone(): 時差をオフセット形式のIDに変換できるか', () => {
    expect(offsetToTimeZone(0)).toBe('+00:00')
    expect(offsetToTimeZone(9)).toBe('+09:00')
    expect(offsetToTimeZone(5.75)).toBe('+05:45')
    expect(offsetToTimeZone(-4.5)).toBe('-04:30')
    expect(offsetToTimeZone(-11)).toBe('-11:00')
    expect(offsetToTimeZone(13)).toBe('+13:00')
  })

  test('formatTimeAtOffset(): 指定した瞬間の各オフセットでの日時を返すか', () => {
    const instant = Temporal.Instant.from('2023-11-09T13:53:27Z')
    expect(formatTimeAtOffset(9, instant)).toBe('2023-11-09T22:53')
    expect(formatTimeAtOffset(0, instant)).toBe('2023-11-09T13:53')
    expect(formatTimeAtOffset(-11, instant)).toBe('2023-11-09T02:53')
    expect(formatTimeAtOffset(5.75, instant)).toBe('2023-11-09T19:38')
    expect(formatTimeAtOffset(13, instant)).toBe('2023-11-10T02:53')
  })

  test('formatTimeAtOffset(): 全オフセットで従来のDate実装と同じ結果になるか', () => {
    const epochMs = Date.UTC(2023, 10, 9, 13, 53, 27)
    const instant = Temporal.Instant.fromEpochMilliseconds(epochMs)
    for (const offset of offsets) {
      const legacy = new Date(epochMs + 60 * 60 * 1000 * offset).toJSON().slice(0, 16)
      expect(formatTimeAtOffset(offset, instant)).toBe(legacy)
    }
  })

  test('convertDateTime(): オフセット間で日時を変換できるか', () => {
    expect(convertDateTime('2023-11-09T22:53', 9, 9)).toBe('2023-11-09T22:53')
    expect(convertDateTime('2023-11-09T22:53', 9, 0)).toBe('2023-11-09T13:53')
    expect(convertDateTime('2023-11-09T22:53', 0, 9)).toBe('2023-11-10T07:53')
    expect(convertDateTime('2023-11-09T00:10', 5.75, -4.5)).toBe('2023-11-08T13:55')
  })

  test('convertDateTime(): 全オフセットの組み合わせで従来のDate実装（UTC基準）と同じ結果になるか', () => {
    const dateTime = '2023-11-09T22:53'
    const baseMs = Date.parse(`${dateTime}:00Z`)
    for (const from of offsets) {
      for (const to of offsets) {
        const legacy = new Date(baseMs + 60 * 60 * 1000 * (to - from)).toJSON().slice(0, 16)
        expect(convertDateTime(dateTime, from, to)).toBe(legacy)
      }
    }
  })
})
