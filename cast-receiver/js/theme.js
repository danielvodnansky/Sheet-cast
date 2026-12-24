window.AbcTheme = {
  apply: function (theme) {
    document.body.classList.toggle("theme-paper", theme === "paper");
    document.body.classList.toggle("theme-dark", theme !== "paper");
  },
};
