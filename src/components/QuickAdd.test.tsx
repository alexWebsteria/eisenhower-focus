import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { QuickAdd } from './QuickAdd'

describe('QuickAdd', () => {
  it('salva un titolo pulito e resetta il campo', async () => {
    const onAdd = vi.fn().mockResolvedValue(undefined)
    render(<QuickAdd onAdd={onAdd} />)

    const input = screen.getByPlaceholderText('Cosa hai in mente?')
    fireEvent.change(input, { target: { value: '  Chiamare Luca  ' } })
    fireEvent.submit(input.closest('form')!)

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalledWith('Chiamare Luca')
    })
    expect(input).toHaveValue('')
  })

  it('non invia un titolo vuoto', () => {
    const onAdd = vi.fn()
    render(<QuickAdd onAdd={onAdd} />)

    fireEvent.submit(screen.getByPlaceholderText('Cosa hai in mente?').closest('form')!)
    expect(onAdd).not.toHaveBeenCalled()
  })
})
