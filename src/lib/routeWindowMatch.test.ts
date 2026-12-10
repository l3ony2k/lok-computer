import { describe, expect, test } from 'bun:test';
import { findRouteWindow } from './routeWindowMatch';

const w = (id: string, componentType: string, zIndex: number, props: Record<string, unknown> = {}) => ({ id, componentType, zIndex, props });

describe('findRouteWindow', () => {
  test('a link without props reuses any window of its Application, frontmost first', () => {
    const windows = [w('a', 'Images', 1001), w('b', 'Images', 1003), w('c', 'Media', 1004)];
    expect(findRouteWindow(windows, 'Images', {})?.id).toBe('b');
  });

  test('every prop the link names must match; others are ignored', () => {
    const windows = [
      w('a', 'Explorer', 1001, { channelSlug: 'one', view: 'grid' }),
      w('b', 'Explorer', 1002, { channelSlug: 'two', view: 'list' }),
    ];
    expect(findRouteWindow(windows, 'Explorer', { channelSlug: 'one' })?.id).toBe('a');
    expect(findRouteWindow(windows, 'Explorer', { channelSlug: 'three' })).toBeUndefined();
  });

  test('object props compare by value, undefined link props are not required', () => {
    const windows = [w('a', 'Media', 1001, { request: { items: [1, 2] } })];
    expect(findRouteWindow(windows, 'Media', { request: { items: [1, 2] }, holdId: undefined })?.id).toBe('a');
    expect(findRouteWindow(windows, 'Media', { request: { items: [3] } })).toBeUndefined();
  });

  test('another Application never matches', () => {
    expect(findRouteWindow([w('a', 'Media', 1001)], 'Images', {})).toBeUndefined();
  });
});
