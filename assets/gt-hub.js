/**
 * GYMTECH Ecosystem Telemetry (GA4 + Real YouTube Embed Watch + APK/PWA Funnel)
 * Zero-cost, non-blocking, privacy-clean, localhost-excluded.
 */
(function () {
  var GA_ID = "G-1237CE8DBM";
  var APK_MANIFEST_URL =
    "https://raw.githubusercontent.com/gymtech25-ai/gymtech-pulse-releases/main/apk-version.json";
  var currentApkVersion = "1.0.5";
  var lang = (document.documentElement && document.documentElement.lang) || "es";
  var isLocal =
    location.hostname === "localhost" || location.hostname === "127.0.0.1";

  try {
    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    if (typeof window.gtag !== "function") {
      window.gtag = gtag;
    }
  } catch (_) {}

  if (!isLocal) {
    gtag("js", new Date());
    gtag("set", "user_properties", {
      app_surface: "web_portal",
      portal_lang: lang,
    });
    gtag("config", GA_ID);

    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
  }

  function gtTrack(eventName, params) {
    if (isLocal || typeof window.gtag !== "function") return;
    var payload = {
      app_surface: "web_portal",
      portal_lang: lang,
    };
    if (params) {
      for (var k in params) {
        if (Object.prototype.hasOwnProperty.call(params, k) && params[k] !== undefined) {
          payload[k] = params[k];
        }
      }
    }
    window.gtag("event", eventName, payload);
  }
  window.gtTrack = gtTrack;

  // Delegated funnel click tracking + outbound UTM attribution
  document.addEventListener(
    "click",
    function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a) return;
      var href = a.getAttribute("href") || "";
      if (!href || href.charAt(0) === "#") return;

      var sectionEl = a.closest("section[id], header, footer");
      var loc = sectionEl ? sectionEl.id || sectionEl.tagName.toLowerCase() : "portal";

      if (href.indexOf(".apk") !== -1) {
        gtTrack("apk_download_click", {
          source_location: loc,
          target_version: currentApkVersion,
        });
        return;
      }

      if (href.indexOf("gymtech-pulse-releases/releases") !== -1) {
        gtTrack("apk_releases_page_click", { source_location: loc });
        return;
      }

      if (href.indexOf("pulse/manual") !== -1) {
        gtTrack("manual_open_click", { source_location: loc });
        return;
      }

      if (href === "pulse/" || href === "../pulse/" || href.indexOf("/pulse/") !== -1) {
        gtTrack("pulse_pwa_launch_click", { source_location: loc });
        return;
      }

      if (href.indexOf("youtube.com") !== -1 || href.indexOf("youtu.be") !== -1) {
        try {
          var u = new URL(a.href);
          if (!u.searchParams.has("utm_source")) {
            u.searchParams.set("utm_source", "gymtech_portal");
            u.searchParams.set("utm_medium", "web");
            u.searchParams.set("utm_campaign", "portal_" + lang);
            u.searchParams.set("utm_content", loc);
            a.href = u.toString();
          }
        } catch (_) {}

        var dest = "youtube_channel";
        if (href.indexOf("sub_confirmation=1") !== -1) dest = "channel_subscribe";
        else if (href.indexOf("playlist?list=") !== -1) dest = "youtube_playlist";
        else if (href.indexOf("watch?v=") !== -1) dest = "youtube_video";

        gtTrack("youtube_outbound_click", {
          destination: dest,
          source_location: loc,
          target_url: href.slice(0, 140),
        });
      }
    },
    true
  );

  // Real YouTube IFrame playback & watch-time milestones (enablejsapi=1)
  function setupYouTubeEmbedWatch() {
    var iframe = document.getElementById("main-yt-iframe");
    if (!iframe) return;

    var playedKeys = {};
    var watch60Keys = {};
    var watch180Keys = {};

    function ensureJsApiSrc() {
      try {
        var src = iframe.getAttribute("src") || "";
        if (
          src &&
          (src.indexOf("youtube-nocookie.com/embed/") !== -1 ||
            src.indexOf("youtube.com/embed/") !== -1) &&
          src.indexOf("enablejsapi=1") === -1
        ) {
          iframe.setAttribute(
            "src",
            src + (src.indexOf("?") === -1 ? "?" : "&") + "enablejsapi=1"
          );
        }
      } catch (_) {}
    }

    function sendListening() {
      try {
        if (iframe.contentWindow) {
          iframe.contentWindow.postMessage(
            JSON.stringify({ event: "listening", id: "gymtech-portal-yt" }),
            "*"
          );
        }
      } catch (_) {}
    }

    iframe.addEventListener("load", function () {
      ensureJsApiSrc();
      sendListening();
      setTimeout(sendListening, 1000);
    });

    ensureJsApiSrc();
    sendListening();

    window.addEventListener("message", function (ev) {
      if (
        typeof ev.origin !== "string" ||
        (ev.origin.indexOf("youtube.com") === -1 &&
          ev.origin.indexOf("youtube-nocookie.com") === -1)
      ) {
        return;
      }
      if (typeof ev.data !== "string") return;
      try {
        var msg = JSON.parse(ev.data);
        if (msg && msg.event === "infoDelivery" && msg.info) {
          var state = msg.info.playerState;
          var ct = Number(msg.info.currentTime || 0);
          var vid = (msg.info.videoData && msg.info.videoData.video_id) || "";
          var vTitle =
            (msg.info.videoData && msg.info.videoData.title) ||
            (document.getElementById("player-title") &&
              document.getElementById("player-title").textContent) ||
            "";
          var key = vid || iframe.src || "active";

          // Pause 90s auto-rotation immediately if user starts watching!
          if (state === 1 && typeof window.stopAutoRotate === "function") {
            window.stopAutoRotate();
          }

          if (state === 1 && !playedKeys[key]) {
            playedKeys[key] = true;
            gtTrack("youtube_video_playing", {
              video_id: vid,
              video_title: String(vTitle).slice(0, 100),
            });
          }
          if (ct >= 60 && !watch60Keys[key]) {
            watch60Keys[key] = true;
            gtTrack("youtube_watch_60s", {
              video_id: vid,
              video_title: String(vTitle).slice(0, 100),
            });
          }
          if (ct >= 180 && !watch180Keys[key]) {
            watch180Keys[key] = true;
            gtTrack("youtube_watch_180s", {
              video_id: vid,
              video_title: String(vTitle).slice(0, 100),
            });
          }
        }
      } catch (_) {}
    });
  }

  // Hydrate live APK version badge from releases repo
  function hydrateApkVersionLabel() {
    fetch(APK_MANIFEST_URL)
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (data) {
        if (!data || !data.version) return;
        currentApkVersion = String(data.version);
        var badges = document.querySelectorAll("[data-apk-version]");
        for (var i = 0; i < badges.length; i++) {
          badges[i].textContent = "v" + currentApkVersion;
        }
      })
      .catch(function () {});
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setupYouTubeEmbedWatch();
      hydrateApkVersionLabel();
    });
  } else {
    setupYouTubeEmbedWatch();
    hydrateApkVersionLabel();
  }
})();
