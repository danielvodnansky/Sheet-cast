window.AbcAutoscroll = {
  follow: function (paper) {
    var line = paper.querySelector(".abcjs-note_selected");
    if (line && line.scrollIntoView) line.scrollIntoView({ block: "center", behavior: "smooth" });
  },
};
