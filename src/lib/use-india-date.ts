import { useSyncExternalStore } from 'react';
const subscribe = () => () => {};
const getDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const serverDate = () => '';
export function useIndiaDate() { return useSyncExternalStore(subscribe, getDate, serverDate); }
