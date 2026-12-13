import { describe, test, expect, beforeAll, afterAll } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import type { Timezone } from '@/interfaces'
import { useTimezoneStore } from '@/stores/timezone'
import { getTimeZoneIds } from '@/utils/time'

describe('timezone.tsのテスト', () => {
  let store: any = null
  //beforeAll：最初に1度だけ実行される
  //beforeEach：各単体テスト関数の前に都度実行される
  //ref : https://testdriven.io/blog/vue-pinia-testing/
  beforeAll(() => {
    //pinia instanceの作成とアクティブ化
    setActivePinia(createPinia())
    store = useTimezoneStore()
  })
  afterAll(() => {
    localStorage.clear()
  })
  test('初期化テスト', () => {
    const expected = { id: '', name: '', utc: '', now: '' }
    expect(store.timezoneList.size).toBe(0)
    expect(store.compareTimezoneList.size).toBe(0)
    expect(store.selectedTimezone).toEqual(expected)
    expect(store.isLoading).toEqual(true) //初期はローディング状態である
  })
  test('タイムゾーン一覧の作成が成功したか', () => {
    store.prepareTImezoneList()
    const tokyo = store.timezoneList.get('Asia/Tokyo') as Timezone
    expect(tokyo).toEqual({
      id: 'Asia/Tokyo',
      name: 'Japan Standard Time',
      utc: '(UTC+09:00)',
      now: ''
    })
    expect(store.timezoneList.size).toBe(getTimeZoneIds().length)
    expect([...store.timezoneList.keys()][0]).toBe('UTC')
  })
  test('updateTime()のテスト(timezoneList.nowをテストし, 時差が反映されていることを確認する)', () => {
    store.updateTime()
    const t1 = store.timezoneList.get('Asia/Tokyo') as Timezone
    const t2 = store.timezoneList.get('UTC') as Timezone
    const actual = (new Date(t1.now).getTime() - new Date(t2.now).getTime()) / 60 / 60 / 1000
    expect(actual).toBe(9)
    expect(t1.utc).toBe('(UTC+09:00)')
    expect(store.isLoading).toEqual(false)
  })
  test('store.selectedTimezoneにTimezoneを格納し取り出せるかテストする', () => {
    store.setSelectedTimezone(store.timezoneList.get('Asia/Tokyo') as Timezone)
    store.getSelectedTimezone()
    expect(store.selectedTimezone.id).toBe('Asia/Tokyo')
    expect(store.selectedTimezone.name).toBe('Japan Standard Time')
  })
  test('store.compareTimezoneListにTimezoneを格納し取り出せるか, keyによる削除ができるかテストする', () => {
    const tokyo = store.timezoneList.get('Asia/Tokyo') as Timezone
    const london = store.timezoneList.get('Europe/London') as Timezone
    store.setCompareTimezoneList('Asia/Tokyo', true, tokyo)
    store.setCompareTimezoneList('Europe/London', true, london)
    expect([...store.compareTimezoneList.keys()]).toEqual(['Asia/Tokyo', 'Europe/London'])

    store.setCompareTimezoneList('Asia/Tokyo', false, tokyo)
    expect([...store.compareTimezoneList.keys()]).toEqual(['Europe/London'])

    //localStorageから読み直せる
    store.getCompareTimezoneList()
    expect([...store.compareTimezoneList.keys()]).toEqual(['Europe/London'])
  })
  test('store.updateCompareTimezoneTime()のテスト（サマータイムが反映される）', () => {
    store.setSelectedTimezone(store.timezoneList.get('Asia/Tokyo') as Timezone)
    store.setCompareTimezoneList('Asia/Tokyo', true, store.timezoneList.get('Asia/Tokyo'))
    store.setCompareTimezoneList('Europe/London', true, store.timezoneList.get('Europe/London'))

    store.updateCompareTimezoneTime('2024-01-15T09:00')
    expect(store.compareTimezoneList.get('Asia/Tokyo')).toMatchObject({
      now: '2024-01-15T09:00',
      utc: '(UTC+09:00)'
    })
    expect(store.compareTimezoneList.get('Europe/London')).toMatchObject({
      now: '2024-01-15T00:00',
      utc: '(UTC+00:00)'
    })

    store.updateCompareTimezoneTime('2024-07-15T09:00')
    expect(store.compareTimezoneList.get('Europe/London')).toMatchObject({
      now: '2024-07-15T01:00',
      utc: '(UTC+01:00)'
    })
  })
  test('旧形式（国コード）のlocalStorageは破棄される', () => {
    const legacyTz = {
      code: 'JP',
      region: 'Japan',
      timezone: 'Tokyo Standard Time',
      utc: '(UTC+09:00)',
      offset: 9,
      description: 'Osaka, Sapporo, Tokyo',
      now: ''
    }
    localStorage.setItem('selectedTimezone', JSON.stringify(legacyTz))
    localStorage.setItem('compareTimezoneList', JSON.stringify([['JP', legacyTz]]))

    store.getSelectedTimezone()
    expect(store.selectedTimezone).toEqual({ id: '', name: '', utc: '', now: '' })
    expect(localStorage.getItem('selectedTimezone')).toBeNull()

    store.getCompareTimezoneList()
    expect(store.compareTimezoneList.size).toBe(0)
    expect(localStorage.getItem('compareTimezoneList')).toBe('[]')
  })
  test('現行形式と旧形式が混在している場合は現行形式だけ残る', () => {
    const tokyo = store.timezoneList.get('Asia/Tokyo') as Timezone
    localStorage.setItem(
      'compareTimezoneList',
      JSON.stringify([
        ['JP', { code: 'JP', offset: 9 }],
        ['Asia/Tokyo', tokyo],
        ['Invalid/Zone', { ...tokyo, id: 'Invalid/Zone' }]
      ])
    )
    store.getCompareTimezoneList()
    expect([...store.compareTimezoneList.keys()]).toEqual(['Asia/Tokyo'])
    expect(JSON.parse(localStorage.getItem('compareTimezoneList') as string)).toHaveLength(1)
  })
  test('壊れたJSONのlocalStorageでもエラーにならない', () => {
    localStorage.setItem('selectedTimezone', '{broken')
    localStorage.setItem('compareTimezoneList', 'not json')
    expect(() => store.getSelectedTimezone()).not.toThrow()
    expect(() => store.getCompareTimezoneList()).not.toThrow()
    expect(store.compareTimezoneList.size).toBe(0)
  })
})
