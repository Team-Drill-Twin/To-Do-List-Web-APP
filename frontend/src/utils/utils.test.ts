import { describe, expect, it } from 'vitest'
import type { Task } from '../types'
import { dayOffset, duePreset, formatDay, fromInputValue, parseUtc, toInputValue } from './dates'
import { filterTasks, isOverdue, moveTask, scheduledTasks, taskStats, type TaskFilters } from './tasks'
import { validateEmail, validateNewPassword, validateText } from './validation'

const now = new Date(2027, 0, 13, 12, 0)

function task(id: number, overrides: Partial<Task> = {}): Task {
  return {
    task_id: id,
    list_id: 1,
    description: `Task ${id}`,
    is_completed: false,
    priority: 'medium',
    due_at: null,
    created_at: `2027-01-01T00:00:0${id}`,
    updated_at: `2027-01-01T00:00:0${id}`,
    ...overrides,
  }
}

const at = (hours: number) => new Date(now.getTime() + hours * 3_600_000).toISOString()
const filters: TaskFilters = { search: '', status: 'all', priority: 'any', sort: 'newest' }
const ids = (tasks: Task[]) => tasks.map((t) => t.task_id)

describe('dates', () => {
  it('reads API timestamps without an offset as UTC', () => {
    expect(parseUtc('2027-01-13T09:30:00').toISOString()).toBe('2027-01-13T09:30:00.000Z')
    expect(parseUtc('2027-01-13T09:30:00+02:00').toISOString()).toBe('2027-01-13T07:30:00.000Z')
  })

  it('round-trips a local input value through UTC', () => {
    const iso = fromInputValue('2027-07-04T18:45')
    expect(iso).toMatch(/Z$/)
    expect(toInputValue(parseUtc(iso!.replace('.000Z', '')))).toBe('2027-07-04T18:45')
    expect(fromInputValue('')).toBeNull()
  })

  it('counts calendar days rather than elapsed hours', () => {
    expect(dayOffset(new Date(2027, 0, 14, 0, 5), new Date(2027, 0, 13, 23, 55))).toBe(1)
    expect(formatDay(new Date(2027, 0, 12, 23, 0), now)).toBe('Yesterday')
  })

  it('never offers a preset in the past', () => {
    expect(duePreset(0, now).getHours()).toBe(17)
    expect(duePreset(0, new Date(2027, 0, 13, 20, 0)).getHours()).toBe(23)
  })
})

describe('tasks', () => {
  const tasks = [
    task(1, { priority: 'low', due_at: at(48) }),
    task(2, { priority: 'high', due_at: at(-1) }),
    task(3, { is_completed: true, due_at: at(-5) }),
    task(4, { description: 'Buy MILK', due_at: at(2) }),
  ]

  it('does not call completed tasks overdue', () => {
    expect(ids(tasks.filter((t) => isOverdue(t, now)))).toEqual([2])
  })

  it('filters by status, priority and search', () => {
    expect(ids(filterTasks(tasks, { ...filters, status: 'open' }, now))).toEqual([4, 2, 1])
    expect(ids(filterTasks(tasks, { ...filters, status: 'overdue' }, now))).toEqual([2])
    expect(ids(filterTasks(tasks, { ...filters, priority: 'low' }, now))).toEqual([1])
    expect(ids(filterTasks(tasks, { ...filters, search: ' milk ' }, now))).toEqual([4])
  })

  it('sorts and keeps completed tasks last', () => {
    expect(ids(filterTasks(tasks, { ...filters, sort: 'due' }, now))).toEqual([2, 4, 1, 3])
    expect(ids(filterTasks(tasks, { ...filters, sort: 'priority' }, now))).toEqual([2, 4, 1, 3])
  })

  it('follows a saved order, with newer tasks first and completed ones last', () => {
    const manual: TaskFilters = { ...filters, sort: 'manual' }
    expect(ids(filterTasks(tasks, manual, now, []))).toEqual([4, 2, 1, 3])
    expect(ids(filterTasks(tasks, manual, now, [1, 2]))).toEqual([4, 1, 2, 3])
  })

  it('moves a task to the place of the one it was dropped on', () => {
    expect(moveTask(tasks, [], 1, 4)).toEqual([1, 4, 2])
    expect(moveTask(tasks, [1, 4, 2], 1, 2)).toEqual([4, 2, 1])
    // Dropping on a completed or missing task changes nothing.
    expect(moveTask(tasks, [1, 4, 2], 1, 3)).toEqual([1, 4, 2])
  })

  it('summarises progress', () => {
    expect(taskStats(tasks, now)).toEqual({
      total: 4, open: 3, done: 1, overdue: 1, dueToday: 2, percent: 25,
    })
    expect(taskStats([], now).percent).toBe(0)
    expect(ids(scheduledTasks(tasks))).toEqual([2, 4, 1])
  })
})

describe('validation', () => {
  it('matches the backend rules', () => {
    expect(validateEmail('a@b.co')).toBeUndefined()
    expect(validateEmail('a@b')).toBeDefined()
    expect(validateNewPassword('1234567')).toBeDefined()
    expect(validateNewPassword('12345678')).toBeUndefined()
    expect(validateText('   ', 'Name', 100)).toBeDefined()
    expect(validateText('x'.repeat(101), 'Name', 100)).toBeDefined()
  })
})
