/* Injects the page script in the main world and relays strictly allowlisted bridge calls to the service worker. */
(function () {
  var ALLOWED_PATHS = { "/ping": "GET", "/pending": "GET", "/answer": "POST", "/track": "POST" };
  var nonceArr = new Uint8Array(16);
  crypto.getRandomValues(nonceArr);
  var channelNonce = Array.from(nonceArr, function (b) { return b.toString(16).padStart(2, "0"); }).join("");

  document.addEventListener("dingcode-bridge-" + channelNonce, function (ev) {
    var detail = ev.detail || {};
    var method = String(detail.method || "GET").toUpperCase();
    var parsed;
    try {
      parsed = new URL(String(detail.url || ""));
    } catch (e) {
      document.dispatchEvent(new CustomEvent("dingcode-bridge-result-" + channelNonce, { detail: { id: detail.id, status: 400, body: "" } }));
      return;
    }
    if (parsed.origin !== "http://127.0.0.1:8763" || ALLOWED_PATHS[parsed.pathname] !== method) {
      document.dispatchEvent(new CustomEvent("dingcode-bridge-result-" + channelNonce, { detail: { id: detail.id, status: 403, body: "" } }));
      return;
    }
    function send(body) {
      chrome.runtime.sendMessage({
        bridge: { id: detail.id, url: parsed.toString(), method: method, body: body }
      }, function (resp) {
        document.dispatchEvent(new CustomEvent("dingcode-bridge-result-" + channelNonce, {
          detail: { id: detail.id, status: resp && resp.status, body: resp && resp.body }
        }));
      });
    }
    var body = detail.body;
    if (body && typeof body.arrayBuffer === "function") {
      body.arrayBuffer().then(function (buf) { send(Array.from(new Uint8Array(buf))); }).catch(function () { send(""); });
    } else {
      send(body || "");
    }
  });

  var prelude = document.createElement("script");
  prelude.textContent = [
    "(function (nonce) {",
    "  window.DINGCODE_BRIDGE_FETCH = function (url, options) {",
    "    options = options || {};",
    "    return new Promise(function (resolve) {",
    "      var id = Math.random().toString(36).slice(2);",
    "      var resEv = 'dingcode-bridge-result-' + nonce;",
    "      function done(ev) {",
    "        if (!ev.detail || ev.detail.id !== id) return;",
    "        document.removeEventListener(resEv, done);",
    "        var body = ev.detail.body || '';",
    "        resolve({ ok: (ev.detail.status || 0) >= 200 && (ev.detail.status || 0) < 300, status: ev.detail.status || 0,",
    "          text: function () { return Promise.resolve(body); },",
    "          json: function () { try { return Promise.resolve(JSON.parse(body)); } catch (e) { return Promise.resolve(null); } } });",
    "      }",
    "      document.addEventListener(resEv, done);",
    "      document.dispatchEvent(new CustomEvent('dingcode-bridge-' + nonce, { detail: { id: id, url: url, method: options.method || 'GET', body: options.body || '' } }));",
    "    });",
    "  };",
    "})(" + JSON.stringify(channelNonce) + ");"
  ].join("\n");
  (document.documentElement || document.head).appendChild(prelude);
  prelude.remove();

  var page = document.createElement("script");
  page.async = false;
  page.src = chrome.runtime.getURL("anno.js");
  (document.documentElement || document.head).appendChild(page);
})();
