/** @vitest-environment jsdom */
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CardRadioGroup } from './CardRadioGroup';

afterEach(cleanup);

it('filters by labels and hints, then keeps keyboard navigation within the results', () => {
  const onSelect = vi.fn();
  render(
    <CardRadioGroup
      ariaLabel="Level"
      idPrefix="test-level"
      browseCatalog
      selected="entry"
      onSelect={onSelect}
      options={[
        { value: 'entry', label: 'Entry level' },
        { value: 'associate', label: 'Associate', hint: 'Office experience' },
        { value: 'blocked', label: 'Office supervisor', disabled: true },
        { value: 'senior', label: 'Senior', hint: 'Office leadership' },
        { value: 'principal', label: 'Principal' },
        { value: 'director', label: 'Director' },
        { value: 'executive', label: 'Executive' },
      ]}
    />,
  );

  const search = screen.getByRole('searchbox', { name: 'Search level options' });
  fireEvent.change(search, { target: { value: 'office' } });
  expect(screen.getByRole('status').textContent).toBe('3 of 7 options');
  expect(screen.queryByRole('radio', { name: 'Entry level' })).toBeNull();

  const associate = screen.getByRole('radio', { name: /Associate/ });
  const senior = screen.getByRole('radio', { name: /Senior/ });
  associate.focus();
  fireEvent.keyDown(associate, { key: 'ArrowRight' });
  expect(document.activeElement).toBe(senior);
  fireEvent.keyDown(senior, { key: 'Home' });
  expect(document.activeElement).toBe(associate);
  fireEvent.keyDown(associate, { key: 'End' });
  expect(document.activeElement).toBe(senior);
  fireEvent.keyDown(senior, { key: 'Enter' });
  expect(onSelect).toHaveBeenCalledWith('senior');

  fireEvent.change(search, { target: { value: 'unmatched' } });
  expect(screen.getByText('No options match your search.')).toBeTruthy();
});
