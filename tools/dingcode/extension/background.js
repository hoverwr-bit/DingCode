/* Proxies strictly allowlisted anno-bridge calls to 127.0.0.1:8763. No other host or path is contacted. */
var ALLOWED_BRIDGE_ROUTES = {
  "GET /ping": true,
  "GET /pending": true,
  "POST /answer": true,
  "POST /track": true
};

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || !msg.bridge) return;
  if (!sender || !sender.tab || sender.frameId !== 0 || typeof sender.url !== "string") {
    sendResponse({ status: 403, body: "" });
    return;
  }
  var pageOrigin = "";
  try {
    var frameUrl = new URL(sender.url);
    if (frameUrl.protocol !== "http:" && frameUrl.protocol !== "https:") {
      sendResponse({ status: 403, body: "" });
      return;
    }
    pageOrigin = frameUrl.origin;
  } catch (e) {
    sendResponse({ status: 403, body: "" });
    return;
  }

  var req = msg.bridge;
  var method = String(req.method || "GET").toUpperCase();
  var parsed;
  try {
    parsed = new URL(String(req.url || ""));
  } catch (e) {
    sendResponse({ status: 400, body: "" });
    return;
  }
  if (parsed.origin !== "http://127.0.0.1:8763" || !ALLOWED_BRIDGE_ROUTES[method + " " + parsed.pathname]) {
    sendResponse({ status: 403, body: "" });
    return;
  }

  var body = req.body;
  if (Array.isArray(body)) body = new Uint8Array(body);
  var headers = { "X-DingCode-Page-Origin": pageOrigin };
  if (method === "POST") headers["Content-Type"] = "text/plain";
  fetch(parsed.toString(), { method: method, headers: headers, body: method === "POST" ? (body || undefined) : undefined, cache: "no-store" })
    .then(function (res) { return res.text().then(function (text) { sendResponse({ status: res.status, body: text }); }); })
    .catch(function () { sendResponse({ status: 0, body: "" }); });
  return true;
});
