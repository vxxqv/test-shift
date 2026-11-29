(() => {
  "use strict";

  function node(tag, value, className) {
    const el = document.createElement(tag);
    if (value !== undefined) el.textContent = value;
    if (className) el.className = className;
    return el;
  }

  function caseLabel(index) {
    return "Case " + String(index + 1).padStart(2, "0");
  }

  function renderCoverage(target, findings) {
    const table = node("table", undefined, "coverage-table");
    const heading = node("tr");
    heading.append(node("th", "Bug"));
    for (const comparison of findings[0].comparisons) {
      const label = node("th", caseLabel(comparison.index));
      label.scope = "col";
      heading.append(label);
    }
    heading.firstChild.scope = "col";
    table.createTHead().append(heading);
    const body = table.createTBody();
    for (const [index, finding] of findings.entries()) {
      const row = body.insertRow();
      const header = node("th");
      const link = node("button", finding.name, "matrix-link");
      link.type = "button";
      link.addEventListener("click", () => {
        const detail = document.getElementById("finding-" + index);
        detail.open = true;
        detail.querySelector("summary").focus();
      });
      header.scope = "row";
      header.append(link);
      row.append(header);
      for (const comparison of finding.comparisons) {
        const cell = row.insertCell();
        const symbol = node("span", comparison.failed ? "✓" : "·", comparison.failed ? "matrix-hit" : "matrix-pass");
        symbol.setAttribute("aria-hidden", "true");
        cell.append(symbol, node("span", comparison.failed ? "Caught" : "Same output", "sr-only"));
      }
    }
    const caption = table.createCaption();
    caption.textContent = "What each input caught";
    target.replaceChildren(table);
  }

  function renderDetails(target, findings, callWith, formatValue) {
    target.replaceChildren(...findings.map((finding, index) => {
      const entry = node("li", undefined, finding.witness ? "finding caught" : "finding missed");
      const detail = node("details");
      detail.id = "finding-" + index;
      const heading = node("summary");
      heading.append(node("span", finding.name), node("span", finding.witness ? "Caught" : "Missed", "outcome"));
      detail.append(heading, node("p", finding.explanation));
      for (const comparison of finding.comparisons.filter(item => item.failed)) {
        const witness = node("div", undefined, "witness");
        witness.append(node("code", callWith(comparison.args)),
          node("span", "Expected " + formatValue(comparison.expected) + " · Got " + formatValue(comparison.actual)));
        detail.append(witness);
      }
      entry.append(detail);
      return entry;
    }));
  }

  function render(matrix, details, findings, callWith, formatValue) {
    renderCoverage(matrix, findings);
    renderDetails(details, findings, callWith, formatValue);
  }

  window.TestShiftReport = { render };
})();
