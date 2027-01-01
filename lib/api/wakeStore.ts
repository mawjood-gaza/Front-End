"use client";

import { useSyncExternalStore } from "react";

const WAKE_DELAY_MS = 8_000;

let activeSlowCount = 0;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): boolean {
  return activeSlowCount > 0;
}

function getServerSnapshot(): boolean {
  return false;
}

export function beginWakeTrack(): () => void {
  let markedSlow = false;
  let finished = false;

  const timer = window.setTimeout(() => {
    if (finished) return;
    markedSlow = true;
    activeSlowCount += 1;
    notify();
  }, WAKE_DELAY_MS);

  return () => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    if (markedSlow) {
      activeSlowCount = Math.max(0, activeSlowCount - 1);
      notify();
    }
  };
}

export function useServerWaking(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// Service unavailable: set when a session refresh could not reach the backend.
// Cookies are kept; the banner offers a retry.
let serviceUnavailable = false;
const unavailableListeners = new Set<() => void>();

function subscribeUnavailable(listener: () => void): () => void {
  unavailableListeners.add(listener);
  return () => {
    unavailableListeners.delete(listener);
  };
}

export function setServiceUnavailable(value: boolean) {
  if (serviceUnavailable === value) return;
  serviceUnavailable = value;
  unavailableListeners.forEach((listener) => listener());
}

export function useServiceUnavailable(): boolean {
  return useSyncExternalStore(
    subscribeUnavailable,
    () => serviceUnavailable,
    () => false,
  );
}
