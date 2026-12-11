(() => {
  if (customElements.get('ssc-size-chart')) return;

  class SscSizeChart extends HTMLElement {
    connectedCallback() {
      this.dialog = this.querySelector('dialog.ssc-dialog');
      if (!this.dialog) return;
      this.trigger = this.querySelector('[data-ssc-open]');

      // Move dialog to <body> so theme containers (transforms, overflow) can't clip it.
      document.body.appendChild(this.dialog);
      // Let the dialog itself take initial focus, so the close (X) button
      // doesn't get auto-focused and show a focus ring on open.
      this.dialog.tabIndex = -1;

      this.trigger.addEventListener('click', () => this.open());
      this.dialog.addEventListener('click', (e) => {
        if (e.target.closest('[data-ssc-close]') || e.target === this.dialog) this.close();
      });
      this.dialog.addEventListener('close', () => {
        document.documentElement.classList.remove('ssc-lock');
        this.trigger && this.trigger.focus({ preventScroll: true });
      });

      this.setupTabs();
      this.dialog.querySelectorAll('.ssc-table-wrap').forEach((w) => this.setupScrollbar(w));
    }

    disconnectedCallback() {
      // Theme editor re-renders the block: remove the orphaned dialog.
      if (this.dialog && this.dialog.parentNode === document.body && !this.isConnected) this.dialog.remove();
    }

    open() {
      if (typeof this.dialog.showModal === 'function') this.dialog.showModal();
      else this.dialog.setAttribute('open', '');
      this.dialog.focus({ preventScroll: true });
      document.documentElement.classList.add('ssc-lock');
      this.dialog.scrollTop = 0;
      this.refreshScrollbars();
    }

    close() {
      if (typeof this.dialog.close === 'function') this.dialog.close();
      else { this.dialog.removeAttribute('open'); this.dialog.dispatchEvent(new Event('close')); }
    }

    setupTabs() {
      const tabs = [...this.dialog.querySelectorAll('[role="tab"]')];
      const select = (tab, focus) => {
        tabs.forEach((t) => {
          const on = t === tab;
          t.setAttribute('aria-selected', on);
          t.tabIndex = on ? 0 : -1;
          const panel = this.dialog.querySelector('#' + CSS.escape(t.getAttribute('aria-controls')));
          if (panel) panel.hidden = !on;
        });
        if (focus) tab.focus();
        tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        this.refreshScrollbars();
      };
      tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => select(tab));
        tab.addEventListener('keydown', (e) => {
          let n = null;
          if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
          if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
          if (e.key === 'Home') n = tabs[0];
          if (e.key === 'End') n = tabs[tabs.length - 1];
          if (n) { e.preventDefault(); select(n, true); }
        });
      });
    }

    setupScrollbar(wrap) {
      const scroller = wrap.querySelector('.ssc-table-scroll');
      const bar = wrap.querySelector('.ssc-scrollbar');
      const thumb = wrap.querySelector('.ssc-scrollbar__thumb');
      const update = () => {
        const { scrollWidth: sw, clientWidth: cw, scrollLeft: sl } = scroller;
        const overflow = sw - cw > 1;
        bar.classList.toggle('is-visible', overflow);
        if (!overflow) return;
        const bw = bar.clientWidth;
        const tw = Math.max(40, (cw / sw) * bw);
        thumb.style.width = tw + 'px';
        thumb.style.transform = `translateX(${(sl / (sw - cw)) * (bw - tw)}px)`;
      };
      scroller.addEventListener('scroll', update, { passive: true });
      new ResizeObserver(update).observe(scroller);
      wrap._sscUpdate = update;

      // Drag the thumb
      let startX = 0, startScroll = 0;
      const move = (e) => {
        const { scrollWidth: sw, clientWidth: cw } = scroller;
        const ratio = (sw - cw) / (bar.clientWidth - thumb.offsetWidth || 1);
        scroller.scrollLeft = startScroll + (e.clientX - startX) * ratio;
      };
      const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
      thumb.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        startX = e.clientX; startScroll = scroller.scrollLeft;
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      });
      update();
    }

    refreshScrollbars() {
      requestAnimationFrame(() => {
        this.dialog.querySelectorAll('.ssc-table-wrap').forEach((w) => w._sscUpdate && w._sscUpdate());
      });
    }
  }

  customElements.define('ssc-size-chart', SscSizeChart);
})();
