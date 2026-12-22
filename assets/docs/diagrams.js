// Draw ```mermaid blocks. Loaded only on pages that have one, after the pinned mermaid.min.js.
if (window.mermaid) {
  mermaid.initialize({
    startOnLoad: false, theme: "dark", securityLevel: "strict",
    themeVariables: { fontFamily: "Inter, system-ui, sans-serif", fontSize: "14px", background: "#222034", primaryColor: "#133546", primaryTextColor: "#eaf2f2", primaryBorderColor: "#43cdb6", lineColor: "#a7c0c6", edgeLabelBackground: "#1a2029" },
  });
  for (const code of document.querySelectorAll("pre > code.language-mermaid")) {
    const div = document.createElement("div");
    div.className = "mermaid";
    div.textContent = code.textContent;
    code.parentElement.replaceWith(div);
  }
  mermaid.run({ querySelector: ".mermaid" });
}
