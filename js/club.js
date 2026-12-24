jQuery(function ($) {
  $(document).foundation();

  var solarImage = document.getElementById('home-solar-image');
  var slideshow = document.querySelector('.slideshow-wrapper');
  if (!solarImage || !slideshow) return;

  function matchSolarWidth() {
    // Keep the fallback size if the external widget has not loaded.
    if (!solarImage.naturalWidth) return;
    var width = solarImage.getBoundingClientRect().width;
    if (width > 0 && slideshow.style.maxWidth !== width + 'px') {
      slideshow.style.maxWidth = width + 'px';
      $(window).trigger('resize');
    }
  }

  solarImage.addEventListener('load', matchSolarWidth);
  if (window.ResizeObserver) {
    new ResizeObserver(matchSolarWidth).observe(solarImage);
  } else {
    window.addEventListener('resize', matchSolarWidth);
  }
  matchSolarWidth();
});
