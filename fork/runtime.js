// What a test may ask of its host (test262's INTERPRETING.md), for the engines that have no hooks for it themselves.
// Plain JavaScript that every one of them compiles: no $262.createRealm and no $262.agent.
var print = function (value) {
  console.log(String(value));
};

var $262 = {
  global: globalThis,
  detachArrayBuffer: function (buffer) {
    buffer.transfer();
  },
  evalScript: function (sourceText) {
    return (0, eval)(sourceText);
  },
  gc: function () {}
};
