window.CastNs = {
  NAMESPACE: "urn:x-cast:com.abccast.score",
  send: function (context, senderId, payload) {
    context.sendCustomMessage(window.CastNs.NAMESPACE, senderId, payload);
  },
};
