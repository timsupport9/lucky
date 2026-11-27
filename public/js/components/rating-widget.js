/**
 * ExpertHub Star Rating & Review Widget (components/rating-widget.js)
 */
(function (global) {
  'use strict';

  class RatingWidget {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      this.maxStars = options.maxStars || 5;
      this.value = Number(options.initialValue || 0);
      this.readOnly = Boolean(options.readOnly);
      this.onChange = typeof options.onChange === 'function' ? options.onChange : () => {};
    }

    render() {
      if (!this.container) return;
      let starsHtml = '';
      for (let i = 1; i <= this.maxStars; i++) {
        const filled = i <= this.value;
        starsHtml += `
          <button type="button" data-star="${i}" ${this.readOnly ? 'disabled' : ''}
            aria-label="Rate ${i} out of ${this.maxStars}"
            style="background:none;border:none;font-size:22px;cursor:${this.readOnly ? 'default' : 'pointer'};color:${filled ? '#f59e0b' : '#cbd5e1'};padding:0 2px;">
            ★
          </button>`;
      }

      this.container.innerHTML = `<div class="eh-rating-widget" role="group" aria-label="Rating">${starsHtml}</div>`;

      if (!this.readOnly) {
        this.container.querySelectorAll('button[data-star]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.value = Number(btn.dataset.star);
            this.render();
            this.onChange(this.value);
          });
        });
      }
    }
  }

  global.EHRatingWidget = RatingWidget;
})(window);
