window.AbcHighlight = {
  clear: function (paper) {
    paper.querySelectorAll(".abcjs-note_selected").forEach(function (el) {
      el.classList.remove("abcjs-note_selected");
    });
  },
};
