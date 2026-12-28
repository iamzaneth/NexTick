import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { useExitTransition } from './useExitTransition';
import './dropdown.css';

interface DropdownOption<T> {
  value: T;
  label: string;
  content?: ReactNode;
}

interface DropdownProps<T extends string | number> {
  label: string;
  value: T;
  options: readonly DropdownOption<T>[];
  onChange?: (value: T) => void;
  disabled?: boolean;
  className?: string;
  menuClassName?: string;
  listLabel?: string;
  align?: 'start' | 'end';
  trigger?: ReactNode;
  title?: string;
}

// Portals keep the menu outside the chart, inspector and dialog scroll containers.
function placeMenu(button: HTMLElement, menu: HTMLElement, align: 'start' | 'end') {
  const rect = button.getBoundingClientRect();
  const edge = 8;
  const gap = 6;
  const below = window.innerHeight - rect.bottom - gap - edge;
  const above = rect.top - gap - edge;
  menu.style.setProperty('--trigger-width', rect.width + 'px');
  menu.style.maxHeight = '';
  const upwards = menu.offsetHeight > below && above > below;
  const space = upwards ? above : below;
  menu.style.maxHeight = Math.max(0, Math.min(menu.offsetHeight, space)) + 'px';

  // Measure with the correct entrance direction before starting the transition.
  menu.dataset.side = upwards ? 'top' : 'bottom';
  const width = menu.offsetWidth;
  const left =
    align === 'end' || rect.left + width > window.innerWidth - edge
      ? rect.right - width
      : rect.left;
  const menuLeft = Math.max(edge, Math.min(left, window.innerWidth - width - edge));
  menu.style.setProperty('--anchor-x', rect.left + rect.width / 2 - menuLeft + 'px');
  menu.style.left = menuLeft + 'px';
  menu.style.top = (upwards ? rect.top - gap - menu.offsetHeight : rect.bottom + gap) + 'px';
  menu.dataset.placed = '';
}

export default function Dropdown<T extends string | number>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  className = '',
  menuClassName = '',
  listLabel = label,
  align = 'start',
  trigger,
  title,
}: DropdownProps<T>) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const search = useRef({ text: '', time: 0 });
  const [cursor, setCursor] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const selectedIndex = Math.max(
    0,
    options.findIndex((item) => item.value === value),
  );
  const selected = options[selectedIndex];
  const open = mounted && cursor !== null && !disabled && options.length > 0;
  const activeIndex = open ? Math.min(cursor, options.length - 1) : -1;

  function openAt(index: number) {
    setMounted(true);
    setCursor(index);
  }

  useExitTransition(menuRef, mounted && !open, () => setMounted(false));

  useLayoutEffect(() => {
    const button = buttonRef.current;
    const menu = menuRef.current;
    if (!open || !button || !menu) {
      return;
    }

    const reposition = () => placeMenu(button, menu, align);
    const onScroll = (event: Event) => {
      if (event.target instanceof Node && event.target.contains(button)) {
        reposition();
      }
    };
    function dismiss(event: Event) {
      const target = event.target;
      if (target instanceof Node && !button?.contains(target) && !menu?.contains(target)) {
        setCursor(null);
      }
    }
    reposition();
    const observer = new ResizeObserver(reposition);
    observer.observe(button);
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        setCursor(null);
      }
    });
    visibility.observe(button);
    window.addEventListener('resize', reposition);
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('scroll', onScroll, true);
    return () => {
      observer.disconnect();
      visibility.disconnect();
      window.removeEventListener('resize', reposition);
      document.removeEventListener('pointerdown', dismiss, true);
      document.removeEventListener('scroll', onScroll, true);
    };
  }, [open, align]);

  useLayoutEffect(() => {
    menuRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  function choose(index: number) {
    setCursor(null);
    onChange?.(options[index].value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        const step = event.key === 'ArrowDown' ? 1 : -1;
        openAt(
          open ? Math.max(0, Math.min(options.length - 1, activeIndex + step)) : selectedIndex,
        );
        break;
      }
      case 'Home':
        openAt(0);
        break;
      case 'End':
        openAt(options.length - 1);
        break;
      case 'Escape':
        if (!open) {
          return;
        }
        event.stopPropagation();
        setCursor(null);
        break;
      case 'Enter':
      case ' ':
        if (!open) {
          return;
        }
        choose(activeIndex);
        break;
      default: {
        if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) {
          return;
        }
        const key = event.key.toLowerCase();
        const prefix =
          open && event.timeStamp - search.current.time < 600 ? search.current.text + key : key;
        const find = (text: string) =>
          options.findIndex((option) => option.label.toLowerCase().startsWith(text));
        const match = find(prefix);
        const index = match >= 0 ? match : find(key);
        search.current = { text: match >= 0 ? prefix : key, time: event.timeStamp };
        if (index < 0) {
          return;
        }
        openAt(index);
      }
    }
    event.preventDefault();
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`dropdown-trigger ${className}`}
        role="combobox"
        aria-label={label}
        aria-description={selected?.label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}-${activeIndex}` : undefined}
        title={title}
        disabled={disabled || !onChange || !options.length}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          if (open) {
            setCursor(null);
          } else {
            openAt(selectedIndex);
          }
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => setCursor(null)}
      >
        {trigger ?? selected?.content ?? selected?.label}
      </button>
      {mounted &&
        createPortal(
          <ul
            ref={menuRef}
            id={id}
            className={`dropdown-menu ${menuClassName}`}
            role="listbox"
            aria-label={listLabel}
            inert={!open}
            onMouseDown={(event) => event.preventDefault()}
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${id}-${index}`}
                role="option"
                aria-label={option.label}
                aria-selected={index === selectedIndex}
                data-active={index === activeIndex}
                onClick={() => choose(index)}
              >
                {option.content ?? option.label}
                {index === selectedIndex && (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m5 12 4.5 4.5L19 7" />
                  </svg>
                )}
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </>
  );
}
