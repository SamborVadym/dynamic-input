export type SegmentType = 'text' | 'tag'

export type Segment = {
  id: string
  type: SegmentType
  value: string
}
