/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { DialogueHistory } from './DialogueHistory'

describe('DialogueHistory', () => {
  it('lists lines and closes on button without requiring advance', () => {
    const onClose = () => {
      closed = true
    }
    let closed = false
    render(
      <DialogueHistory
        open
        lines={[
          { speaker: 'Марта', text: 'Держись ближе к горе.' },
          { speaker: '', text: 'Туман чуть отступает.' },
        ]}
        onClose={onClose}
      />,
    )
    expect(screen.getByRole('dialog', { name: 'История диалога' })).toBeTruthy()
    expect(screen.getByText('Держись ближе к горе.')).toBeTruthy()
    expect(screen.getByText('Туман чуть отступает.')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Закрыть историю'))
    expect(closed).toBe(true)
  })

  it('renders nothing when closed', () => {
    const { container } = render(
      <DialogueHistory open={false} lines={[{ speaker: 'X', text: 'y' }]} onClose={() => {}} />,
    )
    expect(container.querySelector('.dialogue-history')).toBeNull()
  })
})
