import { useState } from 'react'
import { DynamicInput } from './components/DynamicInput'
import { toTemplate } from './lib/segments'
import type { Segment } from './types'

export const App = () => {
  const [value, setValue] = useState<Segment[]>([])

  return (
    <main className="mx-auto max-w-2xl p-4">
      <h1 className="mt-10 mb-6 text-center text-2xl font-bold">Dynamic Input Component</h1>
      <DynamicInput onChange={setValue} />
      <p className="mt-6 text-sm text-gray-600">
        Value: <code data-testid="value">{toTemplate(value)}</code>
      </p>
    </main>
  )
}
