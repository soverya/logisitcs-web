import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'
import { Button } from './Button.tsx'
import { Field } from './Field.tsx'
import { Input } from './Input.tsx'
import { Select } from './Select.tsx'
import { Tabs } from './Tabs.tsx'

test('a button is reachable by keyboard and works with Enter', async () => {
  const onClick = vi.fn()
  render(<Button onClick={onClick}>Save</Button>)
  await userEvent.tab()
  expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  expect(onClick).toHaveBeenCalledOnce()
})

test('a disabled button is skipped by the keyboard and does nothing', async () => {
  const onClick = vi.fn()
  render(
    <Button disabled onClick={onClick}>
      Save
    </Button>,
  )
  await userEvent.tab()
  expect(screen.getByRole('button')).not.toHaveFocus()
  await userEvent.click(screen.getByRole('button'))
  expect(onClick).not.toHaveBeenCalled()
})

test('a busy submit button keeps focus but does not submit again', async () => {
  const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
  render(
    <form onSubmit={onSubmit}>
      <Button type="submit" busy>
        Save
      </Button>
    </form>,
  )
  await userEvent.tab()
  const button = screen.getByRole('button', { name: 'Save' })
  expect(button).toHaveFocus()
  expect(button).toHaveAttribute('aria-busy', 'true')
  await userEvent.keyboard('{Enter}')
  expect(onSubmit).not.toHaveBeenCalled()
})

test('a button does not submit a form unless asked to', () => {
  render(<Button>Clear</Button>)
  expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
})

test('a field ties its label, hint and error to the input', () => {
  render(
    <Field label="Origin city" hint="Exact city name" error="Enter a city">
      {(control) => <Input {...control} />}
    </Field>,
  )
  const input = screen.getByRole('textbox', { name: 'Origin city' })
  expect(input).toBeInvalid()
  expect(input).toHaveAccessibleDescription('Exact city name Enter a city')
})

test('a field without an error is not marked invalid', () => {
  render(
    <Field label="Kind">
      {(control) => (
        <Select {...control}>
          <option>Cargo</option>
        </Select>
      )}
    </Field>,
  )
  const select = screen.getByRole('combobox', { name: 'Kind' })
  expect(select).toBeValid()
  expect(select).not.toHaveAttribute('aria-describedby')
})

function Example() {
  const [value, setValue] = useState('a')
  return (
    <Tabs
      label="View"
      tabs={[
        { value: 'a', label: 'First' },
        { value: 'b', label: 'Second' },
        { value: 'c', label: 'Third' },
      ]}
      value={value}
      onChange={setValue}
    >
      Panel {value}
    </Tabs>
  )
}

test('tabs move with the arrow, Home and End keys and wrap around', async () => {
  render(<Example />)
  await userEvent.tab()
  expect(screen.getByRole('tab', { name: 'First' })).toHaveFocus()

  await userEvent.keyboard('{ArrowRight}')
  expect(screen.getByRole('tab', { name: 'Second', selected: true })).toHaveFocus()
  expect(screen.getByRole('tabpanel', { name: 'Second' })).toHaveTextContent('Panel b')

  await userEvent.keyboard('{End}{ArrowRight}')
  expect(screen.getByRole('tab', { name: 'First', selected: true })).toHaveFocus()
  await userEvent.keyboard('{ArrowLeft}')
  expect(screen.getByRole('tab', { name: 'Third', selected: true })).toHaveFocus()
  await userEvent.keyboard('{Home}')
  expect(screen.getByRole('tab', { name: 'First', selected: true })).toHaveFocus()
})

test('only the selected tab is in the tab order', async () => {
  render(<Example />)
  await userEvent.tab()
  await userEvent.tab()
  expect(screen.getByRole('tabpanel')).toHaveFocus()
})
