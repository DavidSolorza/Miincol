// Helper reutilizable para desplazar el scroll hacia el primer campo inválido de un formulario y enfocarlo
export function scrollToFirstInvalidField(rootSelector = 'form'): void {
  if (typeof document === 'undefined') return;
  setTimeout(() => {
    const target = document.querySelector<HTMLElement>(`${rootSelector} [data-invalid="true"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.focus({ preventScroll: true });
    }
  }, 40);
}
