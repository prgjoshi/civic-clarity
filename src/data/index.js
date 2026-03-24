// src/data/index.js
import { CHICAGO } from './chicago'
import { NYC } from './nyc'

export const CITIES = [
  {
    id: 'chicago',
    name: 'Chicago',
    emoji: '🏙️',
    datasets: CHICAGO,
  },
  {
    id: 'nyc',
    name: 'New York City',
    emoji: '🗽',
    datasets: NYC,
  },
]
