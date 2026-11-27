// @ts-check

(function (allowedPrefixes) {
  'use strict';

  /**
   * @param {() => void} loaded
   */
  var ready = function (loaded) {
    if (document.readyState === 'complete') {
      loaded();
    } else {
      document.addEventListener('readystatechange', function () {
        if (document.readyState === 'complete') {
          loaded();
        }
      });
    }
  };

  ready(function () {
    /** @type {Map<number, HTMLIFrameElement>} */
    var iframes = new Map();

    window.addEventListener('message', function (e) {
      var data = e.data || {};

      if (typeof data !== 'object' || data.type !== 'setHeight' || !iframes.has(data.id)) {
        return;
      }

      var iframe = iframes.get(data.id);

      if ('source' in e && iframe.contentWindow !== e.source) {
        return;
      }

      iframe.height = data.height;

      // Drop the placeholder link of a blockquote embed once its iframe answers.
      var container = iframe.parentNode;
      if (container instanceof HTMLQuoteElement && container.classList.contains('mastodon-embed')) {
        var placeholder = container.querySelector('a');
        if (placeholder) placeholder.remove();
      }
    });

    [].forEach.call(document.querySelectorAll('iframe.mastodon-embed'), function (iframe) {
      // select unique id for each iframe
      var id = 0, failCount = 0, idBuffer = new Uint32Array(1);
      while (id === 0 || iframes.has(id)) {
        id = crypto.getRandomValues(idBuffer)[0];
        failCount++;
        if (failCount > 100) {
          // give up and assign (easily guessable) unique number if getRandomValues is broken or no luck
          id = -(iframes.size + 1);
          break;
        }
      }

      iframes.set(id, iframe);

      iframe.scrolling = 'no';
      iframe.style.overflow = 'hidden';

      iframe.onload = function () {
        iframe.contentWindow.postMessage({
          type: 'setHeight',
          id: id,
        }, '*');
      };

      iframe.onload();
    });

    // Embed codes issued in the blockquote format keep working: each
    // placeholder receives an iframe for the same embed page.
    [].forEach.call(document.querySelectorAll('blockquote.mastodon-embed'), function (container) {
      if (container.dataset.paonEmbedInitialized === 'true') return;
      container.dataset.paonEmbedInitialized = 'true';

      var embedUrl;
      try {
        embedUrl = new URL(container.getAttribute('data-embed-url') || '');
      } catch (_) {
        return;
      }
      if (embedUrl.protocol !== 'https:' && embedUrl.protocol !== 'http:') return;
      if (allowedPrefixes.every(function (prefix) { return !embedUrl.toString().startsWith(prefix); })) return;

      var id = 0, failCount = 0, idBuffer = new Uint32Array(1);
      while (id === 0 || iframes.has(id)) {
        id = crypto.getRandomValues(idBuffer)[0];
        failCount++;
        if (failCount > 100) {
          id = -(iframes.size + 1);
          break;
        }
      }

      var iframe = document.createElement('iframe');
      iframes.set(id, iframe);

      iframe.src = embedUrl.toString();
      iframe.width = '100%';
      iframe.height = '0';
      iframe.allowFullscreen = true;
      iframe.scrolling = 'no';
      iframe.style.border = '0';
      iframe.style.maxWidth = '100%';
      iframe.style.overflow = 'hidden';

      iframe.onload = function () {
        iframe.contentWindow.postMessage({
          type: 'setHeight',
          id: id,
        }, '*');
      };

      container.appendChild(iframe);
    });
  });
})((document.currentScript && document.currentScript.tagName.toUpperCase() === 'SCRIPT' && document.currentScript.dataset.allowedPrefixes) ? document.currentScript.dataset.allowedPrefixes.split(' ') : []);
