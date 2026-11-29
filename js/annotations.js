export function savePageState(pageNumber, canvasEl, stickyContainer) {
  const state = {
    doodle: canvasEl.toDataURL(),
    stickies: [...stickyContainer.querySelectorAll('.sticky-note')].map(el => ({
      text: el.querySelector('textarea').value,
      x: el.style.left,
      y: el.style.top,
      color: el.dataset.color
    }))
  };
  localStorage.setItem(`notebook_page_${pageNumber}`, JSON.stringify(state));
}
