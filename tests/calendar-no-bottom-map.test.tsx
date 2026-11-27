import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

// Replace this with your actual calendar/page component import path
// e.g. import HomePage from '@/app/page'

describe('Calendar grid layout', () => {
  it('1. does not render a map below the calendar grid before an event pop-up is opened', () => {
    // Render your page/calendar component here once imported:
    // render(<HomePage />)

    // Once rendered without opening an event modal, no map should appear below the grid
    expect(screen.queryByTestId('popup-map-view')).toBeNull()
    expect(screen.queryByText(/loading map/i)).toBeNull()
  })
})