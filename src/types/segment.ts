export type SegmentType = 'text' | 'tag'

export type Segment = {
  id: string
  type: SegmentType
  value: string
}

/** Committed segments plus the text still being typed in the editable span. */
export type EditorState = {
  segments: Segment[]
  inputText: string
}

export type CreateId = () => string

export type SegmentsChangeHandler = (value: Segment[]) => void
