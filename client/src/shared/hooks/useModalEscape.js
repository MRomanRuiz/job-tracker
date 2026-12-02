import { useEffect, useRef } from 'react';

const modalStack = [];
let listenerActive = false;

function handleKeyDown(event) {
  if (event.key !== 'Escape' || modalStack.length === 0) {
    return;
  }
  const topModal = modalStack.at(-1);

  event.preventDefault();
  event.stopImmediatePropagation();

  topModal.onEscape();
}

function registerModal(onEscape) {
  const modal = { onEscape };

  modalStack.push(modal);

  if (!listenerActive) {
    globalThis.addEventListener('keydown', handleKeyDown, true);
    listenerActive = true;
  }

  return () => {
    const index = modalStack.indexOf(modal);

    if (index !== -1) {
      modalStack.splice(index, 1);
    }

    if (modalStack.length === 0 && listenerActive) {
      globalThis.removeEventListener('keydown', handleKeyDown, true);
      listenerActive = false;
    }
  };
}

export function useModalEscape(onEscape, isOpen = true) {
  const callbackRef = useRef(onEscape);

  useEffect(() => {
    callbackRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => (isOpen ? registerModal(() => callbackRef.current()) : undefined), [isOpen]);
}
