export function buildBookPages(unitsData) {
  const pages = [];

  // Page 1: Hand-styled Index Page with Dotted Leaders
  pages.push({
    type: 'index',
    html: renderIndexPage(unitsData)
  });

  // Measure height against a hidden test container matching .page-content
  const measurer = document.createElement('div');
  measurer.className = 'page-content measurer';
  document.body.appendChild(measurer);
  const maxHeight = 620; // Adjust to match fixed spread height

  unitsData.forEach((unit) => {
    let currentHtml = `<h2 class="unit-header" style="--accent:${unit.color}">${unit.title}</h2>`;
    measurer.innerHTML = currentHtml;

    unit.sections.forEach((sec) => {
      const blockHtml = renderSectionBlock(sec); // Includes flip-flaps & Q&A cards
      measurer.innerHTML = currentHtml + blockHtml;

      if (measurer.scrollHeight > maxHeight && currentHtml !== '') {
        pages.push({ unitId: unit.id, html: currentHtml });
        currentHtml = blockHtml;
        measurer.innerHTML = currentHtml;
      } else {
        currentHtml += blockHtml;
      }
    });
    if (currentHtml) pages.push({ unitId: unit.id, html: currentHtml });
  });

  measurer.remove();
  return pages;
}
