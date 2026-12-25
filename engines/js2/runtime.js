var print = function(value) {
  console.log('' + value);
};

var $262 = {
  global: globalThis,
  gc: function() {},
  evalScript: function(code) {
    return __js2wasm_global_script_eval(code);
  },
  detachArrayBuffer: function(buffer) {
    __js2wasm_detach_array_buffer(buffer);
  }
};
