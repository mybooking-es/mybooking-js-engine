// eslint-disable-next-line no-undef
define('embeddedPageComponent', ['jquery'], function($) {
  /**
   * The customer pages of the platform (documents, signature) inside My reservation (mybooking E73-F03/F02).
   *
   * The template leaves a container with data-mb-embedded-src (the page URL that the journey gives). Here the
   * iframe is created with embed=1 and our origin (parent_origin): the platform only lets the company websites
   * embed it and only talks to them.
   *
   * Messages from the page ({ source: 'mybooking-embedded-page', type, ... }), only from its origin:
   *   ready -> we send the theme (accent color and font of this website)
   *   resize { height } -> the iframe height
   *   step_completed { step } -> onStepCompleted (refresh the journey)
   *   scroll_top -> the top of the iframe into view
   *   open_step { step } -> onOpenStep (show that step)
   */
  const frames = [];
  let listening = false;
  let callbacks = { onStepCompleted: null, onOpenStep: null };

  function originOf(url) {
    const link = document.createElement('a');
    link.href = url;
    // Old browsers: protocol + host (the default ports are not in host)
    return link.origin || (link.protocol + '//' + link.host);
  }

  function embeddedUrl(url) {
    const separator = url.indexOf('?') > -1 ? '&' : '?';
    return url + separator + 'embed=1&parent_origin=' + encodeURIComponent(window.location.origin);
  }

  function sendTheme(frame) {
    const rootStyle = window.getComputedStyle(document.documentElement);
    const primaryColor = rootStyle.getPropertyValue('--mb-accent-color').trim();
    const fontFamily = window.getComputedStyle(document.body).fontFamily;
    frame.iframe.contentWindow.postMessage({
      source: 'mybooking-parent-page',
      type: 'theme',
      primary_color: primaryColor,
      font_family: fontFamily,
    }, frame.origin);
  }

  function onMessage(event) {
    const frame = frames.find(function(candidate) {
      return candidate.iframe.contentWindow === event.source && candidate.origin === event.origin;
    });
    if (!frame) {
      return;
    }
    const data = event.data;
    if (!data || data.source !== 'mybooking-embedded-page') {
      return;
    }
    switch (data.type) {
      case 'ready':
        sendTheme(frame);
        break;
      case 'resize':
        if (typeof data.height === 'number' && data.height > 0) {
          frame.iframe.style.height = Math.ceil(data.height) + 'px';
        }
        break;
      case 'scroll_top':
        frame.iframe.scrollIntoView({behavior: 'smooth', block: 'start'});
        break;
      case 'step_completed':
        if (callbacks.onStepCompleted) {
          callbacks.onStepCompleted(data.step);
        }
        break;
      case 'open_step':
        if (callbacks.onOpenStep) {
          callbacks.onOpenStep(data.step);
        }
        break;
    }
  }

  return {
    /**
     * Create the iframes of the containers [data-mb-embedded-src] inside the element
     *
     * @param {jQuery} element Where the containers are
     * @param {object} options onStepCompleted(step), onOpenStep(step)
     */
    mount: function(element, options) {
      callbacks = $.extend(callbacks, options || {});
      if (!listening) {
        window.addEventListener('message', onMessage);
        listening = true;
      }
      // The frames that are no longer in the page
      for (let index = frames.length - 1; index >= 0; index--) {
        if (!document.body.contains(frames[index].iframe)) {
          frames.splice(index, 1);
        }
      }
      element.find('[data-mb-embedded-src]').each(function() {
        const container = $(this);
        const url = container.attr('data-mb-embedded-src');
        if (!url || container.find('iframe').length > 0) {
          return;
        }
        const iframe = document.createElement('iframe');
        iframe.src = embeddedUrl(url);
        iframe.title = container.attr('data-mb-embedded-title') || '';
        iframe.setAttribute('scrolling', 'no');
        iframe.style.width = '100%';
        iframe.style.height = '600px';
        iframe.style.border = '0';
        iframe.style.display = 'block';
        container.append(iframe);
        frames.push({iframe: iframe, origin: originOf(url)});
      });
    },
  };
});
