export type LabelSide = 'left' | 'right'

export interface Stop {
  id: string
  city: string
  country: string
  years: string
  lat: number
  lon: number
  /** Which side of the marker the label sits on, so close cities don't overlap. */
  labelSide: LabelSide
}

/** Where I have lived, in order. Each pair of consecutive stops becomes one arc on the globe. */
export const journey: Stop[] = [
  { id: 'florianopolis-1', city: 'Florianópolis', country: 'Brazil', years: '1999–2023', lat: -27.5954, lon: -48.548, labelSide: 'left' },
  { id: 'setubal', city: 'Setúbal', country: 'Portugal', years: '2023–2024', lat: 38.5244, lon: -8.8882, labelSide: 'left' },
  { id: 'florianopolis-2', city: 'Florianópolis', country: 'Brazil', years: '2024–2025', lat: -27.5954, lon: -48.548, labelSide: 'left' },
  { id: 'aachen', city: 'Aachen', country: 'Germany', years: '2025', lat: 50.7753, lon: 6.0839, labelSide: 'left' },
  { id: 'cologne-area', city: 'Cologne area', country: 'Germany', years: 'now', lat: 50.8128, lon: 6.7944, labelSide: 'right' },
]
