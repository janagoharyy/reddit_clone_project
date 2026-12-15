import { useEffect, useState } from 'react';
import { getCommunity } from './api/endpoints';

const cache = new Map(); //key -> Promise of the community (or null if it failed)

export function fetchCommunity(key) {
  if (!cache.has(key)) {
    const p = getCommunity(key)
      .then((res) => res.data)
      .catch(() => {
        cache.delete(key); //do not remember failures
        return null;
      });
    cache.set(key, p);
  }
  return cache.get(key);
}

export const forgetCommunities = () => cache.clear();

//pass null to skip fetching
export function useCommunity(key) {
  const [community, setCommunity] = useState(null);
  useEffect(() => {
    let alive = true;
    setCommunity(null);
    if (key) fetchCommunity(key).then((c) => alive && setCommunity(c));
    return () => {
      alive = false;
    };
  }, [key]);
  return community;
}