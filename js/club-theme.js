// Existing Foundation galleries own their lightbox; avoid opening a second one.
jQuery(function ($) {
  $('[data-clearing] a').off('click.magnificPopup').removeClass('image-popup');
});
