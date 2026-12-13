import { defineStore } from 'pinia'
import type { Timezone } from '@/interfaces'
import { Temporal } from 'temporal-polyfill'
import { convertDateTime, getTimeZoneIds, getTimeZoneName, getZonedTime } from '@/utils/time'

interface State {
  timezoneList: Map<string, Timezone> //key:IANA time zone ID, value:Timezone
  selectedTimezone: Timezone
  isLoading: boolean
  compareTimezoneList: Map<string, Timezone>
}

const emptyTimezone = (): Timezone => ({ id: '', name: '', utc: '', now: '' })

//IANA ID から Timezone を作る（utc は現在時刻時点のもの）
const createTimezone = (id: string): Timezone => {
  return { id, name: getTimeZoneName(id), utc: getZonedTime(id).utc, now: '' }
}

//localStorage の値が現行形式の Timezone か（旧形式は国コードの code を持ち id を持たない）
const isValidTimezone = (value: unknown, validIds: Set<string>): value is Timezone => {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Timezone).id === 'string' &&
    validIds.has((value as Timezone).id)
  )
}

const parseJSON = (str: string | null): unknown => {
  if (str === null) return undefined
  try {
    return JSON.parse(str)
  } catch {
    return undefined
  }
}

/*
 * state:データ本体
 * getters:データの加工
 * actions:データの変更
 */
export const useTimezoneStore = defineStore({
  id: 'timezone',
  state: (): State => {
    return {
      timezoneList: new Map<string, Timezone>(),
      selectedTimezone: emptyTimezone(),
      isLoading: true,
      compareTimezoneList: new Map<string, Timezone>()
    }
  },
  getters: {},
  actions: {
    prepareTImezoneList() {
      this.isLoading = true
      if (this.timezoneList.size > 0) return //一覧は一度だけ作る
      getTimeZoneIds().forEach((id) => {
        this.timezoneList.set(id, createTimezone(id))
      })
    },
    updateTime() {
      const utcTImeList = new Map<string, Timezone>()
      const now = Temporal.Now.instant()

      this.timezoneList.forEach((tz) => {
        utcTImeList.set(tz.id, { ...tz, ...getZonedTime(tz.id, now) })
      })
      this.timezoneList = utcTImeList
      this.isLoading = false
    },
    //localstorageから取得する（旧形式・不正な値は破棄する）
    getSelectedTimezone(): void {
      const value = parseJSON(localStorage.getItem('selectedTimezone'))
      if (value === undefined) return

      const validIds = new Set(getTimeZoneIds())
      if (isValidTimezone(value, validIds)) {
        this.selectedTimezone = createTimezone(value.id)
      } else {
        localStorage.removeItem('selectedTimezone')
        this.selectedTimezone = emptyTimezone()
      }
    },
    //localstorageへセットする
    setSelectedTimezone(timezone: Timezone): void {
      this.selectedTimezone = timezone
      const selectedTimezoneJSON = JSON.stringify(timezone)
      localStorage.setItem('selectedTimezone', selectedTimezoneJSON)
    },
    //localstorageから比較対象のtimezone listを取得する（旧形式・不正な値は破棄する）
    getCompareTimezoneList(): void {
      const compareTimezoneList = new Map<string, Timezone>()
      const value = parseJSON(localStorage.getItem('compareTimezoneList'))
      const entries: unknown[] = Array.isArray(value) ? value : []

      const validIds = new Set(getTimeZoneIds())
      entries.forEach((entry) => {
        const tz = Array.isArray(entry) ? entry[1] : undefined
        if (isValidTimezone(tz, validIds)) {
          compareTimezoneList.set(tz.id, createTimezone(tz.id))
        }
      })
      this.compareTimezoneList = compareTimezoneList

      //破棄した値があれば保存し直す
      if (
        value !== undefined &&
        (!Array.isArray(value) || compareTimezoneList.size !== entries.length)
      ) {
        this.saveCompareTimezoneList()
      }
    },
    //localstorageへ比較対象のtimezone listをセットする
    setCompareTimezoneList(id: string, checked: boolean, timezone: Timezone): void {
      if (checked) {
        this.compareTimezoneList.set(id, timezone)
      } else {
        this.compareTimezoneList.delete(id)
      }
      this.saveCompareTimezoneList()
    },
    saveCompareTimezoneList(): void {
      const compareTimezoneListJSONStr = JSON.stringify([...this.compareTimezoneList])
      localStorage.setItem('compareTimezoneList', compareTimezoneListJSONStr)
    },
    updateCompareTimezoneTime(selectedDateTime: string) {
      const utcTImeList = new Map<string, Timezone>()

      const fromId = this.selectedTimezone.id
      this.compareTimezoneList.forEach((tz) => {
        utcTImeList.set(tz.id, { ...tz, ...convertDateTime(selectedDateTime, fromId, tz.id) })
      })
      this.compareTimezoneList = utcTImeList
    }
  }
})
